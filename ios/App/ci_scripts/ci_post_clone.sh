#!/bin/sh
# Xcode Cloud: tras clonar, genera lo que no está en git y necesita el proyecto de iOS:
# node_modules (los plugins de Capacitor van por Swift Package Manager desde ahí),
# la web empaquetada en ios/App/App/public y capacitor.config.json.
set -eu
cd "$CI_PRIMARY_REPOSITORY_PATH"

export HOMEBREW_NO_AUTO_UPDATE=1 HOMEBREW_NO_INSTALL_CLEANUP=1 HOMEBREW_NO_ENV_HINTS=1
brew install node@22
export PATH="$(brew --prefix node@22)/bin:$PATH"
node -v

npm ci --no-audit --no-fund
node tools/build.js --native
npx cap sync ios
