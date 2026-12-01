# Security

Thanks for taking the time to look. Please report vulnerabilities privately through [GitHub Security Advisories](https://github.com/wielorzeczownik/discord-dm-action/security/advisories/new) instead of a public issue, so there's a chance to fix them first. You'll be credited in the release notes unless you'd rather not be. Only the latest release gets fixes.

## In scope

- the action code in `src/` and the bundle in `dist/` of a released tag
- anything that exposes the bot token, such as logging it or sending it anywhere other than Discord's API
- a message reaching someone not listed in `user-ids`

Problems in Discord itself, in the bot's own setup, or in the `@discordjs/rest` library belong to those projects.
