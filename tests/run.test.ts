import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { REST } from '@discordjs/rest';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';

import { run } from '../src/run.js';

const TOKEN = 'test-token-value';

interface Call {
  url: string;
  init: RequestInit;
}

function fakeDiscord(refusedUsers: string[] = []) {
  const calls: Call[] = [];
  const rest = new REST({
    retries: 0,
    makeRequest: (url, init) => {
      calls.push({ url, init: init as RequestInit });
      if (!url.endsWith('/users/@me/channels')) {
        return Promise.resolve(Response.json({ id: '777' }));
      }
      const { recipient_id: recipient } = JSON.parse(init.body as string) as {
        recipient_id: string;
      };
      return Promise.resolve(
        refusedUsers.includes(recipient)
          ? Response.json(
              { code: 50_007, message: 'Cannot send messages to this user' },
              { status: 403 }
            )
          : Response.json({ id: `9${recipient}` })
      );
    },
  });
  return { rest, calls };
}

function printed(): string {
  return vi
    .mocked(process.stdout)
    .write.mock.calls.map(([chunk]) => String(chunk))
    .join('');
}

function setInputs(inputs: Record<string, string>) {
  for (const [name, value] of Object.entries(inputs)) {
    vi.stubEnv(`INPUT_${name.toUpperCase()}`, value);
  }
}

async function setup(inputs: Record<string, string> = {}) {
  const work = await mkdtemp(path.join(tmpdir(), 'discord-dm-'));
  onTestFinished(() => rm(work, { recursive: true, force: true }));
  const output = path.join(work, 'output');
  await writeFile(output, '');
  vi.stubEnv('GITHUB_OUTPUT', output);
  vi.spyOn(process.stdout, 'write').mockReturnValue(true);
  setInputs({ token: TOKEN, 'user-ids': '42', ...inputs });
  return { work, output };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('run', () => {
  it('opens a DM with the user and sends the message with files', async () => {
    const { work, output } = await setup();
    for (const name of ['a.zip', 'b.zip', 'notes.md']) {
      await writeFile(path.join(work, name), name);
    }
    setInputs({
      title: 'repo v1.0.0',
      'description-file': path.join(work, 'notes.md'),
      files: `${work}/*.zip\n${work}/missing/*`,
    });
    const { rest, calls } = fakeDiscord();

    await run(rest);

    expect(calls.map((call) => call.url)).toEqual([
      'https://discord.com/api/v10/users/@me/channels',
      'https://discord.com/api/v10/channels/942/messages',
    ]);
    expect(JSON.parse(calls[0]?.init.body as string)).toEqual({
      recipient_id: '42',
    });

    const form = calls[1]?.init.body as FormData;
    const payload = form.get('payload_json') as string;
    expect(JSON.parse(payload)).toEqual({
      embeds: [{ title: 'repo v1.0.0', description: 'notes.md' }],
    });
    expect([form.get('files[0]'), form.get('files[1]')]).toEqual([
      expect.objectContaining({ name: 'a.zip' }),
      expect.objectContaining({ name: 'b.zip' }),
    ]);

    const written = await readFile(output, 'utf8');
    expect(written).toContain(
      JSON.stringify([
        { 'user-id': '42', 'channel-id': '942', 'message-id': '777' },
      ])
    );
  });

  it('sends the token only in the Authorization header', async () => {
    await setup({ content: 'hello' });
    const { rest, calls } = fakeDiscord();

    await run(rest);

    expect(calls).toHaveLength(2);
    for (const call of calls) {
      expect(new Headers(call.init.headers).get('authorization')).toBe(
        `Bot ${TOKEN}`
      );
      expect(call.url).not.toContain(TOKEN);
      expect(call.init.body as string).not.toContain(TOKEN);
    }
  });

  it('sends a separate DM to every user on the list', async () => {
    await setup({ 'user-ids': '42\n43, 44,42', content: 'hello' });
    const { rest, calls } = fakeDiscord();

    await run(rest);

    expect(calls.map((call) => call.url)).toEqual([
      'https://discord.com/api/v10/users/@me/channels',
      'https://discord.com/api/v10/channels/942/messages',
      'https://discord.com/api/v10/users/@me/channels',
      'https://discord.com/api/v10/channels/943/messages',
      'https://discord.com/api/v10/users/@me/channels',
      'https://discord.com/api/v10/channels/944/messages',
    ]);
    for (const id of ['42', '43', '44']) {
      expect(printed()).toContain(`::add-mask::${id}`);
    }
  });

  it('keeps sending when one user refuses, then fails', async () => {
    const { output } = await setup({ 'user-ids': '42,43,44', content: 'hi' });
    const { rest, calls } = fakeDiscord(['43']);

    await expect(run(rest)).rejects.toThrow('1 of 3 messages were not sent');

    expect(calls.filter((call) => call.url.endsWith('/messages'))).toHaveLength(
      2
    );
    expect(printed()).toMatch(
      /User 43: .*returned 403: Cannot send messages to this user/
    );
    const written = await readFile(output, 'utf8');
    expect(written).toContain('"user-id":"42"');
    expect(written).toContain('"user-id":"44"');
    expect(written).not.toContain('"user-id":"43"');
  });

  it('refuses an empty message before calling Discord', async () => {
    await setup();
    const { rest, calls } = fakeDiscord();

    await expect(run(rest)).rejects.toThrow('Nothing to send');
    expect(calls).toHaveLength(0);
  });

  it('refuses a user ID that is not a number', async () => {
    await setup({ 'user-ids': '42,@someone', content: 'hello' });
    const { rest, calls } = fakeDiscord();

    await expect(run(rest)).rejects.toThrow('@someone');
    expect(calls).toHaveLength(0);
  });
});
