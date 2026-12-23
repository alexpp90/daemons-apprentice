# Contributing

The most useful thing you can do is **play, and say where you got stuck**.
If a beginner stops at a task, that is a bug in the game, not in the
beginner. [Open an issue](https://github.com/alexpp90/daemons-apprentice/issues/new/choose);
a few words are enough.

## Changing the game

1. Edit `src/daemons-apprentice.sh`. Never edit the scripts in `game/`: they are built.
2. Run `bash tools/build.sh`.
3. Run `bash tests/run_all.sh quick` while you work, and `bash tests/run_all.sh`
   before you open a pull request. [`tests/README.md`](tests/README.md) explains them.

For a new level or a bigger change, please open an issue first.

## Rules of the game

- **Explain first, then ask.** No task needs a command the game has not explained.
- **Plain words, small steps.** Every text fits 80 columns.
- **Only what the system brings along.** It must run on the Mac's Bash 3.2 with
  its BSD tools: no Bash 4 features, no GNU-only options, nothing to install.
- **Harmless.** It writes only into `~/apprentice-playground` and its save file, never
  uses `sudo`, and never goes online.

Contributions are published under the project's licence, [GPL-3.0](LICENSE).
