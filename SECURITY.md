# Security

The game runs real commands on your computer, so problems with its safety
matter most. Examples: it changes something outside `~/apprentice-playground`
and its save file, its guard lets a destructive command through, or one of its
practice labs can be reached from the network.

**To report one,** [open an issue](https://github.com/alexpp90/daemons-apprentice/issues/new/choose).
If the details could be used to harm players, leave them out: just write that
you found a security problem, and you will get a private way to send them.

Fixes go into the latest release. Please check that you have it first.

**What the guard is not:** it is a seatbelt for beginners, not a sandbox. It
checks the commands you type in the game, but it can't look inside scripts you
write yourself and then run.

**Checking your download:** every release lists `SHA256SUMS.txt`. Compare it
with `shasum -a 256 FILE` (Mac) or `sha256sum FILE` (Linux).
