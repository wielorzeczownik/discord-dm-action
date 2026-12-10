<p align="center"><img src="https://raw.githubusercontent.com/wielorzeczownik/discord-dm-action/main/assets/logo.svg" alt="Discord DM Action logo" height="200"/></p>

<h1 align="center">Discord DM Action</h1>

<p align="center">
  <a href="https://github.com/wielorzeczownik/discord-dm-action/actions/workflows/release.yml"><picture><source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/github/actions/workflow/status/wielorzeczownik/discord-dm-action/release.yml?branch=main&style=flat-square&labelColor=2d333b&color=3fb950"/><source media="(prefers-color-scheme: light)" srcset="https://img.shields.io/github/actions/workflow/status/wielorzeczownik/discord-dm-action/release.yml?branch=main&style=flat-square&color=2ea043"/><img src="https://img.shields.io/github/actions/workflow/status/wielorzeczownik/discord-dm-action/release.yml?branch=main&style=flat-square&labelColor=2d333b&color=3fb950" alt="Release"/></picture></a> <a href="https://github.com/wielorzeczownik/discord-dm-action/releases/latest"><picture><source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/github/v/release/wielorzeczownik/discord-dm-action?style=flat-square&labelColor=2d333b&color=3fb950"/><source media="(prefers-color-scheme: light)" srcset="https://img.shields.io/github/v/release/wielorzeczownik/discord-dm-action?style=flat-square&color=2ea043"/><img src="https://img.shields.io/github/v/release/wielorzeczownik/discord-dm-action?style=flat-square&labelColor=2d333b&color=3fb950" alt="Latest Release"/></picture></a> <a href="https://github.com/wielorzeczownik/discord-dm-action/blob/main/LICENSE"><picture><source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/badge/License-MIT-3fb950?style=flat-square&labelColor=2d333b"/><source media="(prefers-color-scheme: light)" srcset="https://img.shields.io/badge/License-MIT-2ea043?style=flat-square"/><img src="https://img.shields.io/badge/License-MIT-3fb950?style=flat-square&labelColor=2d333b" alt="License: MIT"/></picture></a>
  <br/>
  <a href="https://discord.com/developers/docs/intro"><img src="https://img.shields.io/badge/Discord-5865F2?style=flat-square&logo=discord&logoColor=white" alt="Discord"/></a> <a href="https://docs.github.com/actions"><img src="https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white" alt="GitHub Actions"/></a> <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript"/></a>
</p>

A GitHub Action that sends a Discord direct message through your bot. The message can carry plain text, an embed and up to 10 attached files, and it can go to several people at once, each in their own DM.

Webhook actions can only post into a server channel. This one writes to people directly, so they get release notes or build artifacts without joining any server channel.

## Usage

```yaml
- name: Send the release to Discord
  uses: wielorzeczownik/discord-dm-action@<commit-sha> # v1.0.0
  with:
    token: ${{ secrets.DISCORD_BOT_TOKEN }}
    user-ids: ${{ secrets.DISCORD_USER_IDS }}
    title: ${{ github.event.repository.name }} ${{ github.ref_name }}
    url: ${{ github.server_url }}/${{ github.repository }}/releases/tag/${{ github.ref_name }}
    description-file: release-notes.md
    color: '#5865f2'
    files: |
      dist/*.zip
      dist/SHA256SUMS
```

A short text message to a list of people:

```yaml
- uses: wielorzeczownik/discord-dm-action@<commit-sha> # v1.0.0
  with:
    token: ${{ secrets.DISCORD_BOT_TOKEN }}
    user-ids: |
      213721372137213721
      213700000000002137
    content: The nightly build failed, see ${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}
```

Anything Discord's [message object](https://discord.com/developers/docs/resources/message#create-message) allows, such as several embeds or fields, goes through `payload`:

```yaml
- uses: wielorzeczownik/discord-dm-action@<commit-sha> # v1.0.0
  with:
    token: ${{ secrets.DISCORD_BOT_TOKEN }}
    user-ids: ${{ secrets.DISCORD_USER_IDS }}
    payload: |
      {
        "embeds": [
          {
            "title": "Deploy finished",
            "fields": [
              { "name": "Environment", "value": "production", "inline": true },
              { "name": "Commit", "value": "${{ github.sha }}", "inline": true }
            ]
          }
        ]
      }
```

## Inputs

| Name               | Required | Default | Meaning                                                                                                                  |
| ------------------ | -------- | ------- | ------------------------------------------------------------------------------------------------------------------------ |
| `token`            | yes      |         | Bot token. Pass it from a secret.                                                                                        |
| `user-ids`         | yes      |         | Discord user IDs, one per line or separated by commas. Each person gets their own DM. Duplicates are sent once.          |
| `content`          | no       |         | Plain text above the embed, cut to 2000 characters.                                                                      |
| `title`            | no       |         | Embed title.                                                                                                             |
| `url`              | no       |         | Link opened by the embed title.                                                                                          |
| `description`      | no       |         | Embed text in Discord Markdown, cut to 4096 characters.                                                                  |
| `description-file` | no       |         | File with the embed text, read instead of `description`. Handy for release notes.                                        |
| `color`            | no       |         | Embed color as `#rrggbb` or a decimal number.                                                                            |
| `files`            | no       |         | Paths or globs to attach, one per line, up to 10 files in total. Patterns that match nothing are skipped with a warning. |
| `payload`          | no       |         | The whole message as JSON. Replaces `content`, `title`, `url`, `description` and `color`. `files` still apply.           |

The embed is sent when `title` or `description` is set. A message needs at least text, an embed or a file, otherwise the step fails before contacting Discord.

## Outputs

| Name       | Meaning                                                                                   |
| ---------- | ----------------------------------------------------------------------------------------- |
| `messages` | JSON array with `user-id`, `channel-id` and `message-id` for every message that went out. |

## Setting up the bot

1. Create an application in the [Discord Developer Portal](https://discord.com/developers/applications) and copy the token from its **Bot** page into a repository secret.
2. Invite the bot to a server the recipients are in. It needs no permissions, it only has to share a server with them.
3. Copy each recipient's user ID: turn on **Developer Mode** in Discord's advanced settings, then right-click the person and pick **Copy User ID**.

## Limitations

- Discord only lets a bot open a DM with someone who shares a server with it and accepts DMs from server members. Otherwise Discord answers 403 and the run log names the user.
- When one person cannot be reached, the others still get their message, and the step fails afterwards with the number of messages that did not go out.
- Attachments have to fit Discord's upload size limit for a single message.

## Credits

The speech bubble in the logo is the `message-circle` icon from [Feather](https://feathericons.com) by Cole Bemis, and the paper plane is the `paper-airplane` icon from [Heroicons](https://heroicons.com) by Tailwind Labs, Inc. Both are licensed under the [MIT License](https://opensource.org/licenses/MIT). They were scaled, filled and recolored, and the paper plane was rotated.
