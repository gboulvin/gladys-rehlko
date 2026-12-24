# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-18

### Added

- Rehlko cloud integration: sign in with the Rehlko (ex-Kohler Oncue) account, each generator is discovered as a read-only device (engine state, power source, running, load, voltages, engine speed, oil pressure, temperatures, run hours, maintenance and exercise dates).
- Scene triggers `generator_started`, `generator_stopped` and `power_source_changed`, scene action `refresh_generator` and the `generators` dashboard widget.
- Manifest action to test the Rehlko account.
- Manifest texts and documentation in English, French, German and Spanish; new cover image.

### Changed

- The SDK `@gladysassistant/integration-sdk` is at its latest version (0.16.1).

### Removed

- The demo devices, scene trigger, action and widget of the template (weather station, plug, light, switch, motion sensor, camera, Open-Meteo).

[Unreleased]: https://github.com/gboulvin/gladys-rehlko/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-rehlko/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-rehlko/releases/tag/v1.1.0
