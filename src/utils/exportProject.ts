import JSZip from 'jszip';
import type { CodeFiles } from '../types/lesson';
import { CANONICAL_PROJECT_FILES } from './virtualFiles';

export function generateZipFilename(lessonNumber: number, stepNumber: number, stepTitle: string): string {
  const padLesson = String(lessonNumber).padStart(2, '0');
  const padStep = String(stepNumber).padStart(2, '0');
  const cleanTitle = (stepTitle || 'проект')
    .toLowerCase()
    .replace(/[/\\?%*:|"<>#]/g, '')
    .trim()
    .replace(/\s+/g, '-');

  return `${padLesson}-${padStep}-${cleanTitle}.zip`;
}

export interface ExportOptions {
  htmlFileName?: string;
  jsFileName?: string;
  isTheory?: boolean;
}

export function getCompleteHtml(code: CodeFiles, title = 'СмартОфис — Проект'): string {
  const rawHtml = code.html || '';
  const hasDocType = rawHtml.includes('<!DOCTYPE') || rawHtml.includes('<html');

  if (hasDocType) {
    let html = rawHtml;
    // Inject link to style.css if needed
    if (!html.includes('style.css') && code.css && code.css.trim()) {
      if (html.includes('</head>')) {
        html = html.replace('</head>', '  <link rel="stylesheet" href="style.css">\n</head>');
      } else {
        html = `<link rel="stylesheet" href="style.css">\n` + html;
      }
    }
    // Inject script src="main.js" if needed
    if (!html.includes('main.js') && code.js && code.js.trim()) {
      if (html.includes('</body>')) {
        html = html.replace('</body>', '  <script src="main.js"></script>\n</body>');
      } else {
        html = html + `\n<script src="main.js"></script>`;
      }
    }
    return html;
  }

  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="style.css">
</head>
<body>
${rawHtml}
  <script src="main.js"></script>
</body>
</html>`;
}

function buildProjectFiles(
  code: CodeFiles,
  lessonNumber: number,
  pageTitle: string,
  options?: ExportOptions
): Record<string, string> {
  const isTheory = Boolean(options?.isTheory || lessonNumber <= 1);
  if (isTheory) {
    return {
      'index.html': getCompleteHtml(code, pageTitle),
      'style.css': code.css || '/* Стили проекта */\n',
      'main.js': code.js || '// Скрипты проекта\n',
    };
  }

  const htmlFileName = options?.htmlFileName || 'index.html';
  const jsFileName = options?.jsFileName || 'main.js';
  const files: Record<string, string> = {};

  const fullHtml = getCompleteHtml(code, pageTitle);
  if (htmlFileName === 'index.html') {
    files['index.html'] = fullHtml;
  } else {
    files['index.html'] = CANONICAL_PROJECT_FILES['index.html'] || fullHtml;
    files[`pages/${htmlFileName}`] = fullHtml;
  }

  files['css/style.css'] = code.css || CANONICAL_PROJECT_FILES['style.css'] || '/* Стили проекта */\n';

  if (jsFileName === 'data.js') {
    files['js/data.js'] = code.js || CANONICAL_PROJECT_FILES['data.js'] || '';
    files['js/main.js'] = CANONICAL_PROJECT_FILES['main.js'] || '// Скрипты проекта\n';
  } else {
    files['js/main.js'] = code.js || '// Скрипты проекта\n';
    if (lessonNumber >= 5) {
      files['js/data.js'] = CANONICAL_PROJECT_FILES['data.js'] || '';
    }
  }

  return files;
}

export async function downloadProjectZip(
  code: CodeFiles,
  lessonNumber = 1,
  stepNumber = 1,
  stepTitle = 'код',
  pageTitle?: string,
  options?: ExportOptions
): Promise<string> {
  const filename = generateZipFilename(lessonNumber, stepNumber, stepTitle);
  const zip = new JSZip();
  const title = pageTitle || `Вебинар ${lessonNumber} · Шаг ${stepNumber} — ${stepTitle}`;
  const files = buildProjectFiles(code, lessonNumber, title, options);

  for (const [filePath, content] of Object.entries(files)) {
    zip.file(filePath, content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

export async function saveProjectToFolder(
  code: CodeFiles,
  pageTitle = 'СмартОфис — Проект',
  lessonNumber = 1,
  options?: ExportOptions
): Promise<{ success: boolean; message?: string }> {
  if (!('showDirectoryPicker' in window)) {
    return {
      success: false,
      message: 'Браузер не поддерживает прямое сохранение в папку. Скачайте ZIP-архив.',
    };
  }

  try {
    // Request directory from user
    // @ts-expect-error - File System Access API
    const dirHandle = await window.showDirectoryPicker({
      mode: 'readwrite',
    });

    const files = buildProjectFiles(code, lessonNumber, pageTitle, options);
    for (const [filePath, content] of Object.entries(files)) {
      const parts = filePath.split('/');
      const name = parts.pop() as string;
      let targetDir = dirHandle;
      for (const folder of parts) {
        targetDir = await targetDir.getDirectoryHandle(folder, { create: true });
      }
      const fileHandle = await targetDir.getFileHandle(name, { create: true });
      const writable = await fileHandle.createWritable();
      await writable.write(content);
      await writable.close();
    }

    return { success: true };
  } catch (err: any) {
    if (err.name === 'AbortError') {
      return { success: false };
    }
    console.error('Failed to save files to directory:', err);
    return {
      success: false,
      message: err.message || 'Не удалось сохранить файлы в выбранную папку',
    };
  }
}
