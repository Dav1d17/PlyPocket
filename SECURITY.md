# Reporting a security issue

Report suspected vulnerabilities privately using [GitHub security advisories](https://github.com/Dav1d17/PlyPocket/security/advisories/new). Include the app version, Windows version and a minimal reproducible example without private files. Please keep sensitive details out of public issues.

## Trust and updates

Only the current stable Windows release receives fixes. The desktop app checks the public GitHub Releases API at launch. GitHub receives normal network metadata such as your IP address. Files, file names, tool choices and preferences are not sent by the updater. The tools run locally in an isolated renderer with network requests blocked.

Downloads require user action. PlyPocket checks the expected repository URL, executable name, byte count and SHA-256 digest from GitHub. This checks transfer integrity and relies on the security of the repository and GitHub account. Windows builds currently have no Authenticode signature. Keep Windows protections enabled. Treat unfamiliar documents and archives as untrusted.
