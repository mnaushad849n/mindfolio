# Mindfolio

[![Live Site](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-0F766E?style=flat-square)](https://mnaushad849n.github.io/mindfolio/)
[![CI](https://github.com/mnaushad849n/mindfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/mnaushad849n/mindfolio/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-2E8B57?style=flat-square)](LICENSE)

A local research workspace for mental health monitoring, recommender systems and decision support. The static app starts empty. No accounts or server database are required.

**Live app:** [mnaushad849n.github.io/mindfolio](https://mnaushad849n.github.io/mindfolio/)

## Open a workspace

1. Choose **Import workspace** and select a trusted Mindfolio JSON backup, or start an empty workspace.
2. For automatic saves on this device, set a new passphrase. To use memory only, clear **Save an encrypted copy in this browser**. Export before closing a temporary session.
3. Use **Add paper** or **Find papers**. Check the publication status before marking a paper peer-reviewed. Search with the slash key. Select multiple papers for citation and summary drafts.
4. Use **Export → Entire workspace** to make a private JSON backup. To switch workspaces, export first, then use **My workspace → Remove local copy** and import your other file. No cloud sync or password recovery is provided.

Workspaces with source indexes also show the original workbook snapshots, roadmap and paper file links. To read a PDF, open **Paper files**, choose an indexed record and select the original ZIP. The app verifies the PDF against its indexed SHA-256 digest. The archive is read on demand and is never bundled into the backup.

## Privacy and evidence

- The app stores an optional encrypted local copy in IndexedDB. It uses Web Crypto with PBKDF2-SHA-256 and AES-GCM. Display preferences are stored separately. Close all unlocked tabs on shared computers. Use a trusted browser profile, device and deployment.
- **JSON exports are plaintext.** Keep backups, archives, workbooks, source indexes and personal data out of this repository and its issues. Clearing browser storage may remove the only saved copy.
- Normal page requests reach the hosting service. Searches submitted through **Find papers** send your query to Crossref. External links open third-party sites. Avoid entering sensitive data in searches. There are no analytics or background uploads.
- The ranked shortlist uses the selected focus, record coverage, venue, linked objectives, dataset and recency. It is a reading aid. Draft summaries, gap statements and references use recorded fields and need independent checks. Keep proposed, ongoing, completed and unverified work separate. This app is for literature review and research planning. Do not enter identifiable patient data or use it for clinical decisions.

## Development and hosting

The prebuilt site is in `docs/` (`docs/ridge.svg` is emitted from `src/ridge.svg` during build). For GitHub Pages, select **Deploy from a branch**, choose the default branch and **/docs**, then save. All paths are relative.

Use a recent Node.js release and run:

```bash
npm ci
npm run check
npm run build
```

Preview locally with `python -m http.server 8000 --directory docs` and open `http://localhost:8000`. Use HTTPS or localhost for Web Crypto. Third-party notices are in `docs/NOTICE.txt`.

## License

Released under the [MIT License](LICENSE).

## Contact

- GitHub: [github.com/mnaushad849n](https://github.com/mnaushad849n)
- LinkedIn: [Md Naushad](https://www.linkedin.com/in/md-naushad-a9baa9184)
- Email: [md92927@gmail.com](mailto:md92927@gmail.com)
