import type {
  APIEmbed,
  RESTPostAPIChannelMessageJSONBody,
} from 'discord-api-types/v10';

export const CONTENT_LIMIT = 2000;
export const DESCRIPTION_LIMIT = 4096;
export const ATTACHMENT_LIMIT = 10;

export interface MessageInputs {
  content: string;
  title: string;
  url: string;
  description: string;
  color: string;
  payload: string;
}

function truncate(text: string, limit: number): string {
  let result = '';
  for (const character of text) {
    if (result.length + character.length > limit) {
      break;
    }
    result += character;
  }
  return result;
}

export function parseUserIds(raw: string): string[] {
  const ids = [...new Set(raw.split(/[\s,]+/).filter((id) => id !== ''))];
  if (ids.length === 0) {
    throw new Error('The user-ids input needs at least one Discord user ID');
  }
  const invalid = ids.filter((id) => !/^\d+$/.test(id));
  if (invalid.length > 0) {
    throw new Error(
      `The user-ids input takes numeric Discord user IDs, got ${invalid.join(', ')}`
    );
  }
  return ids;
}

export function parseColor(color: string): number | undefined {
  if (color === '') {
    return undefined;
  }
  if (/^#[\da-f]{6}$/i.test(color)) {
    return Number.parseInt(color.slice(1), 16);
  }
  if (/^\d+$/.test(color) && Number(color) <= 0xff_ff_ff) {
    return Number(color);
  }
  throw new Error('The color input must be #rrggbb or a number up to 16777215');
}

function parsePayload(payload: string): RESTPostAPIChannelMessageJSONBody {
  let parsed: unknown;
  try {
    parsed = JSON.parse(payload);
  } catch {
    throw new Error('The payload input is not valid JSON');
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('The payload input must be a JSON object');
  }
  return parsed;
}

export function buildMessage(
  inputs: MessageInputs
): RESTPostAPIChannelMessageJSONBody {
  if (inputs.payload !== '') {
    return parsePayload(inputs.payload);
  }

  const message: RESTPostAPIChannelMessageJSONBody = {};
  if (inputs.content !== '') {
    message.content = truncate(inputs.content, CONTENT_LIMIT);
  }

  if (inputs.title !== '' || inputs.description !== '') {
    const embed: APIEmbed = {};
    if (inputs.title !== '') {
      embed.title = inputs.title;
    }
    if (inputs.url !== '') {
      embed.url = inputs.url;
    }
    if (inputs.description !== '') {
      embed.description = truncate(inputs.description, DESCRIPTION_LIMIT);
    }
    const color = parseColor(inputs.color);
    if (color !== undefined) {
      embed.color = color;
    }
    message.embeds = [embed];
  }

  return message;
}
