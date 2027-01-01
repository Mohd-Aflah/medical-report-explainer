# Changelog

All notable changes to this project are listed here. The form follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

The project has no numbered releases yet. Earlier changes are listed by the date of their commit, taken from `git log`.

## [Unreleased]

### Fixed

- In "Compare values", a typed `9,800` was read as 9.8 and called below the range. A number with a comma or a point before exactly three figures, such as `9,800` or `1.015`, is no longer guessed. The row is not compared, and the page says what to type instead: `9800` for thousands or `9.8` for a decimal. A number that starts with 0, such as `0.450`, is read as a decimal as before.
- A request to an address that cannot be read, such as `//`, stopped the whole local server. It now gets "Not found" and the server keeps running.
- A result printed with a point for thousands, such as `9.800` beside the range `4000 - 11000`, was read as 9.8 and called low. A point before three figures is now read both ways, like a comma, and the result is called high, low or within the range only when both readings give the same answer. A result such as `2.350` beside the range `2.15 - 2.55` is therefore shown without a comparison.

### Added

- Tests for the comparison at the limits: a value equal to a limit, a limit of 0, ranges below zero, and results that must not be compared.
- Tests for how a printed number with a comma is read, and for results below zero, in per cent or beside a unit that holds figures.
- Tests for a cut-off or unreadable reply from Claude, for the kinds of file that are sent, and for a picture over 7 MB.
- `CHANGELOG.md`, `CONTRIBUTING.md` and `SECURITY.md`.

## 2026-12-31

### Added

- Reports are read for free with a local model, and its reply is checked against the report (`a4f47a5`).
- A research paper about this project, linked from the documentation (`72bd467`).

### Changed

- A result is compared only when its place in the report is certain, and explanations are checked by their form (`3175c9e`).
- The project has its own look and new pictures (`c804b9f`).
- Two patterns and background calls are written more explicitly (`a6f4afb`).

## 2026-12-30

### Added

- The explainer is published as a site with value comparison, a visit list, a word list and its documentation inside (`e9ec53e`).

### Changed

- Generated documentation pages are left out of the search for repeated code (`25a8e8e`).

### Fixed

- The comparison table fits on phones (`a32133b`).

## 2026-12-29

### Added

- The tests run on every push (`43a89da`).

### Changed

- The code is formatted (`43a89da`).
- Test packages are installed without running their scripts (`6c05605`).

## 2026-12-28

### Added

- Medical report explainer in seven languages (`952006a`).
- A message that explains what to do when no API key is set (`044d790`).
