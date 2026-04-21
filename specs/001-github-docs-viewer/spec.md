# Feature Specification: GitHub Docs Viewer

**Feature Branch**: `001-github-docs-viewer`  
**Created**: 2026-04-21  
**Status**: Draft  
**Input**: User description: "I want to build a dynamic and reliable web application platform that can sync markdown files from a given github url, preferably pointing to a directory that has markdown files in it... I want a user to be able to publicly access this over the net, enter their url and have it validated that indeed that directory contains markdown files then be able to dynamically build a tree structure of the files with navigation to the different files. The content of these files should be rendered out in human form so that non-technical people are still able to interact with them without having to try understand what each syntax means. Think of a user experience like Notion or Obsidian."

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Enter a GitHub URL and Explore the Document Tree (Priority: P1)

A visitor arrives at the application and is presented with a single input field. They paste a GitHub URL that points to a folder containing markdown files (e.g., documentation stored alongside source code). The application validates the URL, confirms the folder contains at least one markdown file, and then renders a navigable file tree — showing the folder hierarchy and file names in a clean sidebar.

**Why this priority**: This is the entire entry point of the application. Without URL validation and tree generation, no other story can function. It delivers a self-contained MVP the moment a user can see their docs tree.

**Independent Test**: Navigate to the home page, paste a valid GitHub directory URL, submit — a structured file tree appears in the sidebar within a few seconds. This can be verified against any public GitHub repository that has markdown files in a subdirectory.

**Acceptance Scenarios**:

1. **Given** the home page is open, **When** a user enters a valid GitHub URL pointing to a directory that contains `.md` files and submits, **Then** the application displays a hierarchical tree of all markdown files and directories found at that path.
2. **Given** the home page is open, **When** a user enters a URL that does not point to a GitHub directory (e.g., a file URL, a non-GitHub URL, or a malformed string), **Then** the application displays a clear, actionable error message explaining what is wrong and how to correct it.
3. **Given** the home page is open, **When** a user enters a valid GitHub directory URL that contains no `.md` files, **Then** the application displays an informative message stating that no markdown files were found in that location.
4. **Given** the home page is open, **When** a user enters a valid GitHub directory URL for a repository that does not exist or is inaccessible (e.g., a private repo) and no token is available, **Then** the application displays a clear error distinguishing "not found" from "access denied", and offers the user the option to supply a Personal Access Token (PAT) to retry.
5. **Given** a server-side token has been configured at deploy time, **When** a user enters a private repository URL, **Then** the application uses the server-side token transparently — no token prompt is shown to the user.
6. **Given** a user has supplied a PAT via the UI, **When** the token is used to access the repository, **Then** the token is held only for the duration of the browser session and is never persisted to local storage, cookies, or sent to any third party other than the GitHub API.
5. **Given** the file tree has been rendered, **When** the user bookmarks or shares the page URL, **Then** loading that URL in a new browser tab restores the same file tree view without requiring the user to re-enter the GitHub URL.

---

### User Story 2 — Navigate and Read a Markdown Document (Priority: P2)

A user who has already entered a GitHub URL and sees their file tree clicks on any file in the tree. The selected file's content appears in the main content area, rendered as clean, readable prose — headings, paragraphs, lists, tables, code blocks, and images all look natural and require no knowledge of markdown syntax.

**Why this priority**: Once the tree exists, reading documents is the core utility of the application. Without this story the tree is purely decorative.

**Independent Test**: Click any `.md` file in the tree — its content renders immediately in the main content area with no raw markdown syntax visible. This can be independently tested by loading a known repo and comparing rendered output to the expected formatted content.

**Acceptance Scenarios**:

1. **Given** a file tree is visible, **When** the user clicks a markdown file, **Then** the document content renders in the main area with all standard markdown elements (headings, bold/italic, lists, blockquotes, inline code, code blocks, tables, images) displayed as formatted content — no raw markdown syntax is visible.
2. **Given** a file tree is visible and a document is open, **When** the user clicks a different file in the tree, **Then** the main area updates to show the new document without a full page reload.
3. **Given** a document is open, **When** it contains a relative link to another markdown file in the same repository, **Then** clicking that link navigates within the application (not to GitHub.com) and the URL updates to reflect the new file.
4. **Given** a document is open, **When** it contains an image referenced by a relative path, **Then** the image displays inline using the correct GitHub raw content URL.
5. **Given** a document is open, **When** the user uses the browser back button, **Then** they return to the previously viewed document.

---

### User Story 3 — Browse a Nested Directory Structure (Priority: P3)

A user whose repository has nested subdirectories (e.g., `docs/api/`, `docs/guides/`, `docs/reference/`) sees all levels of the hierarchy in the sidebar tree. They can expand and collapse directory nodes and immediately understand the structure of the documentation without needing to know anything about the repository layout.

**Why this priority**: Real-world documentation repositories have nested folders. Without this, the tool is limited to flat single-directory repos. This story makes the application usable for production documentation.

**Independent Test**: Load a public GitHub repository whose docs folder has at least two levels of subdirectories — verify the tree renders all levels, directories are expandable/collapsible, and navigating to a file in a subdirectory works correctly.

**Acceptance Scenarios**:

1. **Given** the source directory contains subdirectories with markdown files, **When** the tree renders, **Then** directories appear as expandable nodes with their child files and sub-directories nested beneath them.
2. **Given** a directory node is collapsed, **When** the user clicks it, **Then** the node expands to reveal its contents without a network request (contents were loaded with the initial tree).
3. **Given** a deeply nested file is the current document, **When** the page loads from a bookmarked URL, **Then** the tree auto-expands the path leading to that file so the user sees its location in context.
4. **Given** the tree is rendered, **When** a directory contains both subdirectories and markdown files, **Then** directories are listed before files (alphabetically within each group).

---

### Edge Cases

- What happens when a GitHub directory URL contains thousands of files? The tree should still render, paginating or lazy-loading tree nodes if GitHub API constraints require it.
- How does the system handle a markdown file that contains raw HTML? The HTML MUST be sanitized; only safe formatting elements are permitted.
- What happens when a markdown file's relative image URL is broken or the image is not accessible? The image should degrade gracefully with an accessible alt text fallback.
- How does the system handle GitHub API rate limiting? Cached responses must be served when the API limit is reached, with a visible (non-blocking) notice to the user.
- What happens if a markdown file contains a wikilink (`[[file]]`) style reference? This is treated as plain text; wikilink syntax is not supported in v1.
- How does the system handle very large markdown files (>1 MB)? The file should still render; if rendering is deferred, the user sees a loading state, never a blank or crashed page.
- What happens when the user enters a URL to a file rather than a directory? The application detects this, informs the user the URL must point to a directory, and offers to use the file's parent directory instead.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST accept a GitHub URL as input and validate that it points to an accessible directory (not a file) on github.com.
- **FR-002**: System MUST query the contents of the given GitHub directory and all subdirectories to discover every `.md` file, up to a reasonable depth limit (assumption: 10 directory levels).
- **FR-003**: System MUST reject URLs that contain no `.md` files and return a human-readable explanation with guidance on correct input.
- **FR-004**: System MUST render the discovered file structure as a hierarchical, collapsible tree in the sidebar, with directories before files at each level.
- **FR-005**: Users MUST be able to select any `.md` file from the tree and have its contents rendered in the main content area.
- **FR-006**: Rendered markdown MUST cover all CommonMark elements: headings (H1–H6), paragraphs, bold, italic, strikethrough, inline code, fenced code blocks with syntax highlighting, ordered and unordered lists, blockquotes, tables, horizontal rules, and images.
- **FR-007**: All rendered content MUST be sanitized to strip or neutralise any HTML or JavaScript that could execute in the browser.
- **FR-008**: Relative internal links between markdown files in the same repository MUST resolve as in-app navigation links rather than external links.
- **FR-009**: Relative image paths in markdown content MUST be rewritten to point to GitHub's raw content CDN URL so images load correctly.
- **FR-010**: The application MUST persist the current GitHub URL and selected file path in the browser URL (as query parameters or path segments) so the view is bookmarkable and shareable.
- **FR-011**: GitHub API responses (file tree and file contents) MUST be cached to avoid redundant requests on repeated views, respecting the cache for a minimum of 5 minutes.
- **FR-012**: The application MUST display clear, distinct error states for: invalid URL format, non-GitHub URL, directory not found (404), access denied (403/private repo with no token), no markdown files found, and GitHub API rate limit exceeded.
- **FR-013a**: The application MUST support a server-side GitHub Personal Access Token configured via environment variable at deploy time. When present, this token is used for all GitHub API requests transparently and is never exposed to the client.
- **FR-013b**: When no server-side token is configured, the application MUST allow a user to supply a GitHub Personal Access Token via the UI to access private repositories. The user-supplied token MUST be held only for the duration of the browser session (in-memory only) and MUST NOT be persisted to local storage, session storage, cookies, or any external service.
- **FR-013c**: A user-supplied token MUST only be sent to the GitHub API (via the server-side proxy). It MUST NOT be visible in page source, logged server-side, or transmitted to any other destination.
- **FR-014**: The application MUST be fully functional with keyboard navigation alone (tree traversal, file selection, scrolling).

### Key Entities

- **Repository Source**: Represents a GitHub URL entered by the user. Contains: raw URL, parsed owner, repository name, branch or ref (default: repository default branch), root directory path within the repository.
- **File Tree Node**: A single item in the directory hierarchy. Contains: name, full path relative to repository root, type (file or directory), depth level, list of child nodes (for directories).
- **Document**: A single markdown file selected for viewing. Contains: file path, raw markdown source, rendered HTML (sanitized), inferred title (first H1 heading or filename if no H1 present).

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can go from entering a valid GitHub URL to reading the first document in under 5 seconds on a standard broadband connection.
- **SC-002**: The file tree renders accurately for repositories containing up to 500 markdown files spread across up to 10 directory levels.
- **SC-003**: 100% of standard CommonMark markdown syntax elements render without any raw syntax characters (`#`, `*`, `` ` ``, `>`, `|`) being visible in the output.
- **SC-004**: Rendered output passes automated XSS safety verification: no user-supplied script content executes in the browser.
- **SC-005**: Sharing a page URL with another person opens the identical document view without requiring re-entry of the GitHub URL.
- **SC-006**: The application is fully navigable using keyboard alone, with no mouse required to reach any document in the tree.
- **SC-007**: Repeat visits to a previously loaded repository load the file tree from cache without triggering GitHub API calls, within the 5-minute cache window.
- **SC-008**: A user-supplied Personal Access Token is never visible in the DOM, browser storage, server logs, or network requests to any destination other than the GitHub API.

---

## Assumptions

- Both public and private GitHub repositories are supported. Private access is enabled by either a server-side environment variable token (for tenant/internal deployments) or a user-supplied Personal Access Token held in-memory only (for ad-hoc private repo access). The server-side token takes precedence when both are present.
- The target deployment environment is a publicly accessible web host; no login or account creation is required to use the application.
- The default branch of the repository is used when no branch/ref is specified in the URL. Branch selection is out of scope for v1.
- Mobile browsers are supported; full responsive layout is required, but a native mobile app is out of scope.
- Wikilink syntax (`[[file]]`) is not supported; only standard CommonMark link syntax is rendered.
- File search or full-text content search within the document set is out of scope for v1.
- The GitHub URL must point to a directory (not a file or a repository root without a path). If a user enters a repository root URL, this is treated as a valid input pointing to the root directory.
- The application does not persist or store any user data; entered URLs are used only within the browser session and the browser URL bar.
- GitHub API is the sole data source; no server-side database is required.
- Syntax highlighting for code blocks uses a client-safe, pre-built highlighting library bundled at build time (no runtime CDN fetch).
