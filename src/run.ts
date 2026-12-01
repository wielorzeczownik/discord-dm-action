import { readFile } from 'node:fs/promises';
import path from 'node:path';

import * as core from '@actions/core';
import * as glob from '@actions/glob';
import type { RawFile } from '@discordjs/rest';
import { DiscordAPIError, REST } from '@discordjs/rest';
import type {
  APIDMChannel,
  APIMessage,
  RESTPostAPIChannelMessageJSONBody,
} from 'discord-api-types/v10';
import { Routes } from 'discord-api-types/v10';

import { ATTACHMENT_LIMIT, buildMessage, parseUserIds } from './message.js';

const TIMEOUT_MS = 120_000;

async function readDescription(): Promise<string> {
  const file = core.getInput('description-file');
  if (file === '') {
    return core.getInput('description');
  }
  try {
    return await readFile(file, 'utf8');
  } catch {
    throw new Error(`description-file ${file} cannot be read`);
  }
}

async function collectFiles(): Promise<RawFile[]> {
  const patterns = core.getMultilineInput('files');
  if (patterns.length === 0) {
    return [];
  }

  const globber = await glob.create(patterns.join('\n'), {
    matchDirectories: false,
  });
  const paths = await globber.glob();
  if (paths.length === 0) {
    core.warning(
      `No files matched ${patterns.join(', ')}, sending the message alone`
    );
  }
  if (paths.length > ATTACHMENT_LIMIT) {
    throw new Error(
      `${paths.length} files matched, Discord takes at most ${ATTACHMENT_LIMIT}`
    );
  }

  return Promise.all(
    paths.map(async (file) => ({
      name: path.basename(file),
      data: await readFile(file),
    }))
  );
}

function isEmpty(message: RESTPostAPIChannelMessageJSONBody): boolean {
  return Object.keys(message).length === 0;
}

interface Delivery {
  'user-id': string;
  'channel-id': string;
  'message-id': string;
}

async function deliver(
  rest: REST,
  userId: string,
  message: RESTPostAPIChannelMessageJSONBody,
  files: RawFile[]
): Promise<Delivery> {
  const channel = (await rest.post(Routes.userChannels(), {
    body: { recipient_id: userId },
  })) as APIDMChannel;
  const sent = (await rest.post(Routes.channelMessages(channel.id), {
    body: message,
    files,
  })) as APIMessage;
  return { 'user-id': userId, 'channel-id': channel.id, 'message-id': sent.id };
}

function describeError(error: unknown): string {
  if (error instanceof DiscordAPIError) {
    return `Discord ${error.method} ${error.url} returned ${error.status}: ${error.message}`;
  }
  return error instanceof Error ? error.message : String(error);
}

export async function run(rest = new REST({ timeout: TIMEOUT_MS })) {
  const token = core.getInput('token', { required: true });
  core.setSecret(token);
  const userIds = parseUserIds(core.getInput('user-ids', { required: true }));
  for (const userId of userIds) {
    core.setSecret(userId);
  }

  const message = buildMessage({
    content: core.getInput('content'),
    title: core.getInput('title'),
    url: core.getInput('url'),
    description: await readDescription(),
    color: core.getInput('color'),
    payload: core.getInput('payload'),
  });
  const files = await collectFiles();
  if (isEmpty(message) && files.length === 0) {
    throw new Error(
      'Nothing to send, set content, title, description, payload or files'
    );
  }

  rest.setToken(token);
  const deliveries: Delivery[] = [];
  const failures: string[] = [];
  for (const userId of userIds) {
    try {
      const delivery = await deliver(rest, userId, message, files);
      deliveries.push(delivery);
      core.info(`Sent message ${delivery['message-id']} to user ${userId}`);
    } catch (error) {
      const reason = `User ${userId}: ${describeError(error)}`;
      failures.push(reason);
      core.error(reason);
    }
  }

  core.setOutput('messages', JSON.stringify(deliveries));
  if (failures.length > 0) {
    throw new Error(
      `${failures.length} of ${userIds.length} messages were not sent`
    );
  }
}
