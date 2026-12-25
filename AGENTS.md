# Working in this repository

This renders the TYPO3 documentation. It is a thin layer on top of
[phpDocumentor/guides](https://github.com/phpDocumentor/guides), which sits in
`vendor/phpdocumentor/guides` and is worth reading before changing anything —
much of what looks like our behaviour is theirs, and a fix sometimes belongs
upstream rather than here.

## Commands

The `Makefile` is the single source of truth; `make help` lists everything.
Every target runs in Docker by default. Append `ENV=local` to use the PHP on
your host instead, which is faster.

    make pre-commit-test      # what CI runs: fix-code-style, test, code-style,
                              # static-code-analysis, test-monorepo
    make test-integration     # rendering fixtures (the slow one, ~2 min)
    make test-unit
    make test-api             # api.typo3.org output of tests/Api (Docker only)
    make code-style           # check;  make fix-code-style  applies
    make phpstan
    make docs                 # renders Documentation/ into Documentation-GENERATED-temp
    make compare-guides GUIDES=../guides
                              # renders real manuals with a guides checkout and
                              # its merge base, and reports the differences
    make assets               # rebuilds the theme's CSS and JS

Run `make pre-commit-test` before proposing a commit. `make githooks` installs
it as a pre-commit hook.

CI delegates to these same targets rather than reimplementing them, so a
target that only exists in `.github/workflows/` is a target contributors
cannot run. Keep new checks in the `Makefile` and have the workflow call them.
The one exception is the check that the committed theme assets match a fresh
build: only `check-built-assets.yaml` runs it, because it rewrites the working
tree and would add a full asset build to every pre-commit run.

## Things that will bite you

**Built assets are committed.** `packages/typo3-docs-theme/resources/public/`
holds the compiled `css/theme.css` and `js/theme.min.js`. Change the SCSS in
`assets/sass/` or the JS in `assets/js/`, then run `make assets` and commit the
result. Never edit the compiled files by hand — the next build overwrites them,
and a PR whose SCSS and CSS disagree ships a change nobody sees. `make assets`
is reproducible: rebuilding an unchanged tree produces byte-identical files, so
a rebuild that shows no diff is the check that a compiled file is genuine.

**All of the theme's JavaScript is one vite bundle.** `assets/js/theme.js` is
the entry; it imports the classic scripts beside it and the React search
application from `resources/js/`. Add a new file there and it does nothing
until the entry imports it. The bundle is an IIFE because
`footerAssets.html.twig` loads it as a classic script, so nothing may rely on
top-level `await` or on being a module at runtime.

**`packages/typo3-api` is tested by `make test-api` only.** api.typo3.org is
rendered by the `phpdoc/phpdoc` image, not by anything in `vendor/`, so
`pre-commit-test` does not cover the template or the phpDocumentor extensions
in `packages/typo3-api/extensions/`. Run `make test-api` after changing them.
It renders the classes in `tests/Api/input/` and compares the JSON with
`tests/Api/expected/`, which you update like an integration fixture: copy
`tests/Api/temp/json/` over it. `PHPDOC_IMAGE` in the `Makefile` pins the image
by digest.

**Integration fixtures are generated, not written.** Each case under
`tests/Integration/tests*/` has `input/` and `expected/`; running the test
writes `temp/`. To update an expectation, run the test, look at what changed,
and copy `temp/` over `expected/` — never hand-edit `expected/`. Cases under
`tests-full/` compare the whole HTML file, so a change to the `<head>` or the
menu shows up there; the others compare only the content region between
markers. A `temp/` directory is gitignored.

**Integration tests do not use the network.** What docs.typo3.org,
api.typo3.org and Packagist answer is recorded in
`tests/Integration/http-fixtures/<host>/<path>`, and an address without a
recording is answered as not found. A new fixture that links to another
manual, names a PHP class or a Composer package needs its answers recorded:
run the tests with `RECORD_HTTP=1`, then cut the recordings down with
`php tests/Integration/Http/trim-recordings.php`, and check that the tests
pass with the network off (`docker run --network none …`).

**`--config` is not optional.** `vendor/bin/guides` resolves the project
configuration from the working directory, not from the input path. Rendering a
manual whose `guides.xml` lives in a subdirectory without `--config=<that dir>`
silently renders with default settings — no theme, no interlinks — and the
output looks plausible. Always pass both:

    vendor/bin/guides run <dir> --output=<out> --config=<dir>

`bin/guides`, which the Docker image runs, adds `--config=<dir>` itself when
`<dir>` has a `guides.xml`; `vendor/bin/guides` does not.

**A manual is the real test.** The fixtures are small. Before claiming a
rendering change works, render a real manual against this checkout and compare
it with a render from `main` — the TYPO3 Core Changelog, at around 3900 pages,
is the one that finds things. Use the `php:8.4-cli` container with
`-d memory_limit=4096M`, and mount the checkout and the manual under one root,
because the CLI resolves the input path relative to the working directory.

**The theme knows which manual it renders** by the `interlink-shortcode` in
`guides.xml` — that is what makes a page's permalink, and what the
changelog-specific behaviour keys on. A manual without one has no permalinks,
which several features have to tolerate.

## Layout

`packages/` holds six packages that are sub-split to their own read-only
repositories. Their `composer.json` files are kept in sync by
`monorepo-builder`: change the root `composer.json`, then run `make monorepo`;
`make test-monorepo` validates it.

`packages/typo3-docs-theme` is where almost everything lives — directives, text
roles, node renderers, Twig templates and the SCSS. `packages/typo3-docs-theme-md`
renders Markdown beside the HTML.

## Updating dependencies

Composer resolves for the PHP version in `config.platform.php` of the root
`composer.json`, whichever PHP runs it. `config.platform` fixes only the PHP
version. `phpdocumentor/dev-server` also requires `ext-inotify` and
`ext-pcntl`, so on a host without them `composer update` stops. Add
`--ignore-platform-req=ext-inotify --ignore-platform-req=ext-pcntl` to every
`composer update`, `require`, `remove` and `install`. The `Makefile` installs
with `--ignore-platform-reqs`.
Without Composer on the host, run each `composer` command through the image
that the `Makefile` uses, and keep the flags, because that image lacks both
extensions as well:

    docker run -i --rm --user $(id -u):$(id -g) -v$PWD:/app composer:2 composer …

**Update only the packages the change is about.** `composer update <package>
-W` moves that package and its dependencies, root requirements included. A
full `composer update` moves everything, and a new `phpdocumentor/guides` can
change the rendered output and with it the integration fixtures of a pull
request that is about something else. This also applies when the PHP floor
changes: raise `require.php` and `config.platform.php` together, and update
only the packages that the new floor makes necessary. Raise other requirements
in a change of their own. Raise `php` in every `packages/*/composer.json` as
well: `make test-monorepo` fails while they differ from the root, and
`make monorepo` copies their value back into the root. The PHP version also
appears in other files, such as the Docker images, the CI workflows,
`phpstan.neon` and `.ddev/config.yaml`. `git show --stat 388892f0` lists the
files that the raise to PHP 8.4 changed. Not every change in that commit is a
version string.

`composer update --lock` moves no package: it rewrites the hash and refreshes
package metadata such as mirrors and URLs.

**Resolve a conflict in `composer.lock` by resolving again, not by editing
it.** During a rebase `--ours` is the branch you rebase onto, so take its lock
file and run the branch's own update again. During a `git merge` the sides
swap: there `--theirs` is `main`. If `composer.json` conflicts as
well, resolve it first and `git add composer.json`, because the update reads
it. `GIT_EDITOR=true` keeps the commit message, so `git rebase --continue`
opens no editor. Then:

    git checkout --ours composer.lock
    composer update <package> -W --ignore-platform-req=ext-inotify --ignore-platform-req=ext-pcntl
    git add composer.lock
    GIT_EDITOR=true git rebase --continue

After any rebase that changed `composer.lock`, run `composer install` with the
same two flags: `vendor/` is not part of the rebase.

## Commits and pull requests

The documentation's commit conventions apply here too: see
[Commit messages](https://docs.typo3.org/permalink/h2document:commit-messages).
In short — prefix the summary with `[TASK]`, `[BUGFIX]`, or `[FEATURE]`,
explain in the body why the change is needed rather than what the diff already
shows, and end with the trailers:

    Assisted-by: Product Version <noreply@example.com>
    Signed-off-by: Jane Doe

`Assisted-by:` names the tool or model whenever AI helped with more than a
spelling check, and goes before the human's `Signed-off-by:`. Credit a person
with `Co-authored-by:` instead — here that trailer is for people and for
dependabot, never for a model.

A `Releases:` trailer does not belong here: it marks which per-version branches
a change applies to, and this repository has none.

This repository holds code, not only documentation, so it has one more
prefix: a change that touches only documentation — `Documentation/`, a README,
or this file — gets `[DOCS]`, also when it corrects an error in it.

A breaking change gets `[!!!]` in front of the prefix, as in the TYPO3 Core:
`[!!!][TASK] Require PHP 8.4`. A change is breaking when a project that uses
the Docker image, the GitHub Action, or a `t3docs/*` package has to change
something on its side, for example its PHP version or a setting in
`guides.xml`. Say in the body who is affected and what they have to do.

Branch from a freshly fetched `origin/main` and name the branch `task/<what>`.

Pull requests into `main` go through a merge queue — use **Merge when ready**
rather than merging directly. See `Documentation/Developer/Contributing.rst`.
