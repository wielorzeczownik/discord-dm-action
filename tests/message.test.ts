import { describe, expect, it } from 'vitest';

import type { MessageInputs } from '../src/message.js';
import {
  buildMessage,
  DESCRIPTION_LIMIT,
  parseColor,
  parseUserIds,
} from '../src/message.js';

const empty: MessageInputs = {
  content: '',
  title: '',
  url: '',
  description: '',
  color: '',
  payload: '',
};

describe('parseUserIds', () => {
  it('splits on new lines and commas and drops duplicates', () => {
    expect(parseUserIds('42\n43, 44,,42\n')).toEqual(['42', '43', '44']);
  });

  it('needs at least one ID', () => {
    expect(() => parseUserIds(' \n, ')).toThrow('at least one');
  });

  it('names every ID that is not a number', () => {
    expect(() => parseUserIds('42, @someone, abc')).toThrow('@someone, abc');
  });
});

describe('parseColor', () => {
  it('reads hex and decimal colors', () => {
    expect(parseColor('#8d80B6')).toBe(9_273_526);
    expect(parseColor('9273526')).toBe(9_273_526);
    expect(parseColor('')).toBeUndefined();
  });

  it.each(['purple', '#fff', '16777216', '-1'])('rejects %s', (color) => {
    expect(() => parseColor(color)).toThrow('color input');
  });
});

describe('buildMessage', () => {
  it('puts the embed fields into one embed', () => {
    expect(
      buildMessage({
        ...empty,
        title: 'repo v1.0.0',
        url: 'https://example.com',
        description: '## Notes',
        color: '#8d80b6',
      })
    ).toEqual({
      embeds: [
        {
          title: 'repo v1.0.0',
          url: 'https://example.com',
          description: '## Notes',
          color: 9_273_526,
        },
      ],
    });
  });

  it('sends content alone without an embed', () => {
    expect(
      buildMessage({ ...empty, content: 'hello', color: '#000000' })
    ).toEqual({ content: 'hello' });
  });

  it('cuts long text without splitting a character', () => {
    const message = buildMessage({ ...empty, description: '😀'.repeat(5000) });
    expect(message.embeds?.[0]?.description).toBe(
      '😀'.repeat(DESCRIPTION_LIMIT / 2)
    );
  });

  it('lets the payload replace every other input', () => {
    expect(
      buildMessage({ ...empty, title: 'ignored', payload: '{"content":"raw"}' })
    ).toEqual({ content: 'raw' });
  });

  it.each(['not json', '[1]', 'null', '"text"'])(
    'rejects the payload %s',
    (payload) => {
      expect(() => buildMessage({ ...empty, payload })).toThrow(
        'payload input'
      );
    }
  );

  it('returns an empty message when nothing is set', () => {
    expect(buildMessage(empty)).toEqual({});
  });
});
