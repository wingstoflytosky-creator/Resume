# Resume — The Devil's Bookmark

Windows x64 desktop edition of [Reactive Resume v6.1.2](https://github.com/reactive-resume/reactive-resume/tree/eaef632040c2544bd78cbec96ae604972d5cbb03). The upstream source is pinned in the `upstream` Git submodule. Upstream is MIT licensed, copyright Amruth Pillai; the desktop wrapper is separately branded by The Devil's Bookmark.

## Windows
Download the installer or portable EXE from [Releases](https://github.com/wingstoflytosky-creator/Resume/releases). Docker Desktop with Linux containers/WSL2 is required. On launch the desktop app starts Docker Desktop if installed, provisions a local PostgreSQL database and the pinned Reactive Resume container, waits for health checks, then opens the editor in a secure Electron window. First use requires internet to download the container images; later local editing can work without internet, except features requiring remote fonts, providers or services. No hosting account or mandatory API key. Guest mode is enabled. Resume records and uploads persist in Docker named volumes; removing those volumes deletes local data. Export important resumes and back up volumes. The app does not publish local documents to the internet automatically. Public sharing links are local-only unless a separate public deployment is configured.

The window and interface use an obsidian/crimson theme and the existing Devil's Bookmark logo. The theme leaves document paper and export templates untouched. The original Reactive Resume functionality is retained, not reimplemented. Windows installer is unsigned unless signing is configured.

## Develop
```sh
git clone --recurse-submodules https://github.com/wingstoflytosky-creator/Resume.git
cd Resume
npm install
npm test
npm start
npm run dist
```
The default backend uses the upstream release image. To build your own engine from the pinned source, run `docker build -t ghcr.io/reactive-resume/reactive-resume:v6.1.2 upstream` with Docker BuildKit. CI checks backend health and builds the Windows binaries, publishing directly to GitHub Releases rather than Actions artifact storage.

The Devil's Bookmark · https://devilsbookmark.com/ · Desktop adaptation with ChatGPT.
