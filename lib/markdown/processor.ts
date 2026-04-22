import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";
import rehypeSanitize from "rehype-sanitize";

interface ProcessOptions {
  owner: string;
  repo: string;
  rootPath?: string;
  ref?: string | null;
}

function preprocessMarkdown(markdown: string, options: ProcessOptions) {
  const owner = options.owner;
  const repo = options.repo;
  const root = options.rootPath || "";
  const ref = options.ref || "main";

  const encodePath = (p: string) => p.split('/').map(encodeURIComponent).join('/');

  // Rewrite relative markdown links like [text](file.md), ./file.md or ../file.md
  markdown = markdown.replace(/\[([^\]]+)\]\(((?!https?:\/\/|\/)[^)\s#]+)(#[^)]+)?\)/g, (m, text, target, hash) => {
    if (!/\.md(\b|$)/i.test(target)) return m;
    const newPath = target.replace(/^\.\/|^\.\.\//, "");
    const refQuery = options.ref ? `&ref=${encodeURIComponent(options.ref)}` : "";
    return `[${text}](/view/${owner}/${repo}/${encodePath(newPath)}?root=${encodeURIComponent(root)}${refQuery}${hash || ""})`;
  });

  // Rewrite images like ![alt](images/foo.png) or ![alt](./images/foo.png)
  markdown = markdown.replace(/!\[([^\]]*)\]\(((?!https?:\/\/|\/)[^)\s]+)\)/g, (m, alt, src) => {
    const imagePath = src.replace(/^\.\/|^\.\.\//, "");
    return `![${alt}](https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${encodePath(imagePath)})`;
  });

  return markdown;
}

export async function processMarkdown(markdown: string, options: ProcessOptions) {
  const pre = preprocessMarkdown(markdown, options);
  const pipeline = unified().use(remarkParse).use(remarkGfm).use(remarkRehype, { allowDangerousHtml: false }).use(rehypeSanitize).use(rehypeStringify);
  const file = await pipeline.process(pre);
  return String(file);
}
