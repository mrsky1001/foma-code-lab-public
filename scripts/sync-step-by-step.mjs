import fs from 'fs';
import path from 'path';

const lessonsDir = path.resolve('content/lessons');

const UTILITY_CSS = `/* Утилитные классы (без inline style) */
.is-hidden { display: none; }
.card-title-link { text-decoration: none; color: inherit; }
.btn-block { width: 100%; }
.btn-submit-spaced { margin-top: 10px; }
.btn-lg { padding: 10px 20px; font-size: 15px; }
.calc-note { font-size: 12px; color: #666666; }
.empty-message-text { margin: 10px 0 20px 0; }
.booking-title { font-size: 16px; margin-bottom: 5px; }
.booking-meta { font-size: 13px; color: #666666; }
.booking-summary { text-align: right; }
.booking-price { font-size: 16px; font-weight: 700; color: #007bff; }
.booking-status { font-size: 12px; color: #28a745; }
.toast-hiding { opacity: 0; transform: translateY(10px); transition: opacity 0.3s ease, transform 0.3s ease; }
.form-alert.is-visible { display: block; }`;

function transformHtml(html, isLesson4) {
  let out = html;

  if (isLesson4) {
    out = out
      .replace(/id="my-bookings-nav"/g, 'id="myBookingsNavItem"')
      .replace(/id="auth-nav-btn"/g, 'id="authNavBtn"')
      .replace(/© 2024 СмартОфис/g, '© 2026 СмартОфис. Все права защищены.')
      .replace(/info@smartofis\.ru/g, 'info@smartoffice.ru');
  }

  out = out
    .replace(/\s+style="text-decoration:\s*none;\s*color:\s*inherit;"/g, ' class="card-title-link"')
    .replace(/<li id="myBookingsNavItem"\s+style="display:\s*none;">/g, '<li id="myBookingsNavItem" class="is-hidden">')
    .replace(/<li id="my-bookings-nav"\s+style="display:\s*none;">/g, '<li id="myBookingsNavItem" class="is-hidden">')
    .replace(/class="btn btn-primary"\s+style="width:\s*100%;\s*margin-top:\s*10px;"/g, 'class="btn btn-primary btn-block btn-submit-spaced"')
    .replace(/class="btn btn-primary"\s+style="width:\s*100%;"/g, 'class="btn btn-primary btn-block"')
    .replace(/<div\s+style="font-size:\s*12px;\s*color:\s*#666;">/g, '<div class="calc-note">')
    .replace(/<p\s+style="margin-top:\s*16px;\s*color:\s*#64748b;">/g, '<p class="empty-message-text">')
    .replace(/<img src="img\/logo\.svg"([^>]*?)\s+onerror="this\.style\.display='none'"/g, '<img src="img/logo.svg"$1');

  return out;
}

function transformCss(css, isPractice) {
  if (!isPractice) return css;
  let out = css;
  if (!out.includes('.is-hidden')) {
    out = out.trimEnd() + '\n\n' + UTILITY_CSS;
  }
  return out;
}

function transformJs(js, isLesson4) {
  let out = js;

  if (isLesson4) {
    out = out
      .replace(/getElementById\('my-bookings-nav'\)/g, "getElementById('myBookingsNavItem')")
      .replace(/getElementById\('auth-nav-btn'\)/g, "getElementById('authNavBtn')")
      .replace(/getElementById\('toast-container'\)/g, "getElementById('toastContainer')")
      .replace(/container\.id = 'toast-container';/g, "container.id = 'toastContainer';");
  }

  // 1. Remove inline styles in JS template literals
  out = out
    .replace(/\s+style="text-decoration:\s*none;\s*color:\s*inherit;"/g, ' class="card-title-link"')
    .replace(/<p\s+style="margin:\s*10px 0 20px 0;">/g, '<p class="empty-message-text">')
    .replace(/class="btn btn-primary"\s+style="padding:\s*10px 20px;\s*font-size:\s*15px;"/g, 'class="btn btn-primary btn-lg"')
    .replace(/class="btn btn-outline"\s+style="padding:\s*10px 18px;\s*font-size:\s*15px;"/g, 'class="btn btn-outline btn-lg"')
    .replace(/<h3\s+style="font-size:\s*16px;\s*margin-bottom:\s*5px;">/g, '<h3 class="booking-title">')
    .replace(/<div\s+style="font-size:\s*13px;\s*color:\s*#666;">/g, '<div class="booking-meta">')
    .replace(/<div\s+style="text-align:\s*right;">/g, '<div class="booking-summary">')
    .replace(/<div\s+style="font-size:\s*16px;\s*font-weight:\s*700;\s*color:\s*#007bff;">/g, '<div class="booking-price">')
    .replace(/<span\s+style="font-size:\s*12px;\s*color:\s*#28a745;">/g, '<span class="booking-status">');

  // 2. Replace .style.* manipulations in practice JS with CSS classes
  out = out
    .replace(/container\.style\.cssText\s*=\s*[^;]+;/g, "container.className = 'toast-container';")
    .replace(/const colors = \{[^}]+\};\s*\r?\n\s*toast\.style\.cssText\s*=\s*[^;]+;/g, "toast.className = 'toast toast-' + type;")
    .replace(/toast\.style\.transition\s*=\s*'[^']+';\s*\r?\n\s*toast\.style\.opacity\s*=\s*'0';\s*\r?\n\s*toast\.style\.transform\s*=\s*'translateY\(10px\)';/g, "toast.classList.add('toast-hiding');")
    .replace(/toast\.style\.opacity\s*=\s*'0';\s*\r?\n\s*toast\.style\.transform\s*=\s*'translateY\(10px\)';/g, "toast.classList.add('toast-hiding');")
    .replace(/toast\.style\.transition\s*=\s*'[^']+';/g, "// transition задана в классе .toast-hiding")
    .replace(/if\s*\(myBookingsNavItem\)\s*myBookingsNavItem\.style\.display\s*=\s*'block';/g, "if (myBookingsNavItem) {\n      myBookingsNavItem.classList.remove('is-hidden');\n    }")
    .replace(/if\s*\(myBookingsNavItem\)\s*myBookingsNavItem\.style\.display\s*=\s*'none';/g, "if (myBookingsNavItem) {\n      myBookingsNavItem.classList.add('is-hidden');\n    }")
    .replace(/if\s*\(alertBox\)\s*alertBox\.style\.display\s*=\s*'none';/g, "if (alertBox) {\n        alertBox.classList.remove('is-visible', 'alert-danger');\n      }")
    .replace(/alertBox\.style\.display\s*=\s*'block';/g, "alertBox.classList.add('is-visible');");

  // 3. Remove typeof checks
  out = out
    .replace(/if\s*\(!container\s*\|\|\s*typeof\s+OFFICE_ROOMS\s*===\s*'undefined'\)\s*return;/g, "if (!container) {\n    return;\n  }")
    .replace(/if\s*\(!form\s*\|\|\s*typeof\s+OFFICE_ROOMS\s*===\s*'undefined'\)\s*return;/g, "if (!form) {\n    return;\n  }")
    .replace(/if\s*\(!container\s*\|\|\s*typeof\s+MOCK_BOOKINGS\s*===\s*'undefined'\)\s*return;/g, "if (!container) {\n    return;\n  }")
    .replace(/if\s*\(typeof\s+MOCK_BOOKINGS\s*!==\s*'undefined'\)\s*\{/g, "if (MOCK_BOOKINGS) {");

  // 4. Replace ternaries with explicit if / else
  out = out
    .replace(
      /window\.location\.href\s*=\s*isPages\s*\?\s*'\.\.\/index\.html'\s*:\s*'index\.html';/g,
      "let targetUrl = 'index.html';\n          if (isPages) {\n            targetUrl = '../index.html';\n          }\n          window.location.href = targetUrl;"
    )
    .replace(
      /authNavBtn\.href\s*=\s*isPages\s*\?\s*'login\.html'\s*:\s*'pages\/login\.html';/g,
      "let loginUrl = 'pages/login.html';\n      if (isPages) {\n        loginUrl = 'login.html';\n      }\n      authNavBtn.href = loginUrl;"
    )
    .replace(
      /const q = \(searchInput \? searchInput\.value : ''\)\.toLowerCase\(\)\.trim\(\);/g,
      "let rawQuery = '';\n    if (searchInput) {\n      rawQuery = searchInput.value;\n    }\n    const q = rawQuery.toLowerCase().trim();"
    )
    .replace(
      /const price = selectedOption \? Number\(selectedOption\.dataset\.price \|\| 0\) : 0;/g,
      "let price = 0;\n    if (selectedOption) {\n      price = Number(selectedOption.dataset.price || 0);\n    }"
    )
    .replace(
      /const total = \(selectedRoom \? selectedRoom\.pricePerHour : 450\) \* hours;\s*\r?\n\s*if \(MOCK_BOOKINGS\) \{\s*\r?\n\s*MOCK_BOOKINGS\.unshift\(\{\s*\r?\n\s*id: String\(appNumber\),\s*\r?\n\s*roomTitle: selectedRoom \? selectedRoom\.title : 'Офис',/g,
      "let roomPrice = 450;\n    let roomTitle = 'Офис';\n    if (selectedRoom) {\n      roomPrice = selectedRoom.pricePerHour;\n      roomTitle = selectedRoom.title;\n    }\n    const total = roomPrice * hours;\n\n    if (MOCK_BOOKINGS) {\n      MOCK_BOOKINGS.unshift({\n        id: String(appNumber),\n        roomTitle: roomTitle,"
    )
    .replace(
      /const total = \(selectedRoom \? selectedRoom\.pricePerHour : 450\) \* hours;/g,
      "let roomPrice = 450;\n    if (selectedRoom) {\n      roomPrice = selectedRoom.pricePerHour;\n    }\n    const total = roomPrice * hours;"
    )
    .replace(
      /roomTitle: selectedRoom \? selectedRoom\.title : 'Офис',/g,
      "roomTitle: selectedRoom.title,"
    );

  // Popular badge ternary inside template literal (initRoomDetails)
  if (out.includes("${room.isPopular ? '<span class=\"room-badge badge-popular\">Популярное</span>' : ''}")) {
    out = out.replace(
      /(container\.innerHTML = `\s*\r?\n\s*<div class="room-details-card">)/,
      "let popularBadge = '';\n  if (room.isPopular) {\n    popularBadge = '<span class=\"room-badge badge-popular\">Популярное</span>';\n  }\n\n  $1"
    );
    out = out.replace(
      /\$\{room\.isPopular \? '<span class="room-badge badge-popular">Популярное<\/span>' : ''\}/g,
      '${popularBadge}'
    );
  }

  // 5. Enforce curly braces on single-line if statements
  out = out
    .replace(/^(\s*)if\s*\(([^)]+)\)\s*return;/gm, '$1if ($2) {\n$1  return;\n$1}')
    .replace(/^(\s*)if\s*\(([^)]+)\)\s*clearInterval\(([^)]+)\);/gm, '$1if ($2) {\n$1  clearInterval($3);\n$1}')
    .replace(/^(\s*)if\s*\(([^)]+)\)\s*roomSelect\.value\s*=\s*roomId;/gm, '$1if ($2) {\n$1  roomSelect.value = roomId;\n$1}')
    .replace(/^(\s*)if\s*\(([^)]+)\)\s*pricePerHourSpan\.textContent\s*=\s*([^;]+);/gm, '$1if ($2) {\n$1  pricePerHourSpan.textContent = $3;\n$1}')
    .replace(/^(\s*)if\s*\(([^)]+)\)\s*totalPriceSpan\.textContent\s*=\s*([^;]+);/gm, '$1if ($2) {\n$1  totalPriceSpan.textContent = $3;\n$1}')
    .replace(/^(\s*)if\s*\(([^)]+)\)\s*searchInput\.addEventListener\(([^)]+)\);/gm, '$1if ($2) {\n$1  searchInput.addEventListener($3);\n$1}')
    .replace(/^(\s*)if\s*\(([^)]+)\)\s*nextBtn\.addEventListener\('click',\s*\(\)\s*=>\s*\{\s*([^}]+)\s*\}\);/gm, "$1if ($2) {\n$1  nextBtn.addEventListener('click', () => { $3 });\n$1}")
    .replace(/^(\s*)if\s*\(([^)]+)\)\s*prevBtn\.addEventListener\('click',\s*\(\)\s*=>\s*\{\s*([^}]+)\s*\}\);/gm, "$1if ($2) {\n$1  prevBtn.addEventListener('click', () => { $3 });\n$1}")
    .replace(/^(\s*)if\s*\(index >= slides\.length\)\s*currentSlide = 0;/gm, '$1if (index >= slides.length) {\n$1  currentSlide = 0;\n$1}')
    .replace(/^(\s*)else if\s*\(index < 0\)\s*currentSlide = slides\.length - 1;/gm, '$1else if (index < 0) {\n$1  currentSlide = slides.length - 1;\n$1}')
    .replace(/^(\s*)else\s+currentSlide = index;/gm, '$1else {\n$1  currentSlide = index;\n$1}');

  return out;
}

function updateExplanation(filePath, exp, isLesson4) {
  let out = exp;

  if (isLesson4) {
    out = out
      .replace(/my-bookings-nav/g, 'myBookingsNavItem')
      .replace(/auth-nav-btn/g, 'authNavBtn')
      .replace(/toast-container/g, 'toastContainer');
  }

  // Update specific step explanations to match new clean code
  if (filePath.includes('20-details-ternary.md')) {
    out = `# Условный рендеринг (if / else)

В базе данных у некоторых комнат \`isPopular: true\`, а у некоторых \`false\`. Как вывести бейдж «Популярное» только для избранных комнат?

Чтобы код был понятным и читаемым, мы заранее создадим переменную \`popularBadge\` с пустой строкой \`''\`, и если \`room.isPopular\` истинно — положим в неё готовый HTML-тег \`<span>\`:

\`\`\`js
let popularBadge = '';
if (room.isPopular) {
  popularBadge = '<span class="room-badge badge-popular">Популярное</span>';
}
\`\`\`

А затем просто подставим \`\${popularBadge}\` внутрь блока \`room-badges\`.

## 🛠 Задание
Внутри функции \`initRoomDetails\`, перед \`container.innerHTML\` объявите переменную \`popularBadge\`, а внутри блока \`room-badges\` выведите \`\${popularBadge}\`:

\`\`\`js
let popularBadge = '';
if (room.isPopular) {
  popularBadge = '<span class="room-badge badge-popular">Популярное</span>';
}
\`\`\`

\`\`\`html
<div class="room-badges">
  <span class="room-badge">\${room.capacity}</span>
  <span class="room-badge">\${room.area}</span>
  \${popularBadge}
</div>
\`\`\``;
    return out;
  }

  // Update Lesson 4 toast steps to use CSS classes instead of style.cssText
  if (filePath.includes('04-js-dom') && filePath.includes('05-toast-create-container.md')) {
    out = out.replace(/container\.style\.cssText\s*=\s*[^;`]+;?/g, "container.className = 'toast-container';");
  }
  if (filePath.includes('04-js-dom') && filePath.includes('06-toast-create-element.md')) {
    out = out
      .replace(/const colors = \{[^}]+\};\s*\r?\n\s*toast\.style\.cssText\s*=\s*[^;]+;/g, "toast.className = 'toast toast-' + type;")
      .replace(/toast\.style\.cssText\s*=\s*[^;]+;/g, "toast.className = 'toast toast-' + type;");
  }
  if (filePath.includes('04-js-dom') && filePath.includes('09-toast-animation-out.md')) {
    out = out.replace(
      /toast\.style\.transition[\s\S]*?toast\.style\.transform\s*=\s*'translateY\(10px\)';/g,
      "toast.classList.add('toast-hiding');"
    );
  }
  if (filePath.includes('04-js-dom') && filePath.includes('20-auth-logged-in-ui.md')) {
    out = out.replace(/myBookingsNavItem\.style\.display\s*=\s*'block';/g, "myBookingsNavItem.classList.remove('is-hidden');");
  }
  if (filePath.includes('04-js-dom') && filePath.includes('22-auth-logout-redirect.md')) {
    out = out.replace(
      /window\.location\.href\s*=\s*isPages\s*\?\s*'\.\.\/index\.html'\s*:\s*'index\.html';[^`\r\n]*/g,
      "let targetUrl = 'index.html';\n  if (isPages) {\n    targetUrl = '../index.html';\n  }\n  window.location.href = targetUrl;"
    );
  }
  if (filePath.includes('04-js-dom') && filePath.includes('23-auth-logged-out.md')) {
    out = out
      .replace(/myBookingsNavItem\.style\.display\s*=\s*'none';/g, "myBookingsNavItem.classList.add('is-hidden');")
      .replace(
        /authNavBtn\.href\s*=\s*isPages\s*\?\s*'login\.html'\s*:\s*'pages\/login\.html';/g,
        "let loginUrl = 'pages/login.html';\n      if (isPages) {\n        loginUrl = 'login.html';\n      }\n      authNavBtn.href = loginUrl;"
      );
  }

  // Update inline styles / typeof / ternaries inside explanation code snippets too
  out = out
    .replace(/typeof\s+OFFICE_ROOMS\s*===\s*'undefined'/g, 'false')
    .replace(/if\s*\(!container\s*\|\|\s*false\)\s*return;/g, 'if (!container) {\n    return;\n  }')
    .replace(/if\s*\(!form\s*\|\|\s*false\)\s*return;/g, 'if (!form) {\n    return;\n  }')
    .replace(/if\s*\(typeof\s+MOCK_BOOKINGS\s*!==\s*'undefined'\)\s*\{/g, 'if (MOCK_BOOKINGS) {')
    .replace(/if\s*\(!container\s*\|\|\s*typeof\s+MOCK_BOOKINGS\s*===\s*'undefined'\)\s*return;/g, 'if (!container) {\n    return;\n  }')
    .replace(/\s+style="text-decoration:\s*none;\s*color:\s*inherit;"/g, ' class="card-title-link"')
    .replace(/<p\s+style="margin:\s*10px 0 20px 0;">/g, '<p class="empty-message-text">')
    .replace(/class="btn btn-primary"\s+style="padding:\s*10px 20px;\s*font-size:\s*15px;"/g, 'class="btn btn-primary btn-lg"')
    .replace(/class="btn btn-outline"\s+style="padding:\s*10px 18px;\s*font-size:\s*15px;"/g, 'class="btn btn-outline btn-lg"')
    .replace(/<h3\s+style="font-size:\s*16px;\s*margin-bottom:\s*5px;">/g, '<h3 class="booking-title">')
    .replace(/<div\s+style="font-size:\s*13px;\s*color:\s*#666;">/g, '<div class="booking-meta">')
    .replace(/<div\s+style="text-align:\s*right;">/g, '<div class="booking-summary">')
    .replace(/<div\s+style="font-size:\s*16px;\s*font-weight:\s*700;\s*color:\s*#007bff;">/g, '<div class="booking-price">')
    .replace(/<span\s+style="font-size:\s*12px;\s*color:\s*#28a745;">/g, '<span class="booking-status">')
    .replace(/if\s*\(alertBox\)\s*alertBox\.style\.display\s*=\s*'none';/g, "if (alertBox) {\n        alertBox.classList.remove('is-visible', 'alert-danger');\n      }")
    .replace(/alertBox\.style\.display\s*=\s*'block';/g, "alertBox.classList.add('is-visible');")
    .replace(/const q = \(searchInput \? searchInput\.value : ''\)\.toLowerCase\(\)\.trim\(\);/g, "let rawQuery = '';\n    if (searchInput) {\n      rawQuery = searchInput.value;\n    }\n    const q = rawQuery.toLowerCase().trim();")
    .replace(/const price = selectedOption \? Number\(selectedOption\.dataset\.price \|\| 0\) : 0;/g, "let price = 0;\n    if (selectedOption) {\n      price = Number(selectedOption.dataset.price || 0);\n    }")
    .replace(/const total = \(selectedRoom \? selectedRoom\.pricePerHour : 450\) \* hours;/g, "let roomPrice = 450;\n    if (selectedRoom) {\n      roomPrice = selectedRoom.pricePerHour;\n    }\n    const total = roomPrice * hours;")
    .replace(/roomTitle: selectedRoom \? selectedRoom\.title : 'Офис',/g, "roomTitle: selectedRoom ? selectedRoom.title : 'Офис',")
    .replace(/class="btn btn-primary"\s+style="width:\s*100%;\s*margin-top:\s*10px;"/g, 'class="btn btn-primary btn-block btn-submit-spaced"')
    .replace(/class="btn btn-primary"\s+style="width:\s*100%;"/g, 'class="btn btn-primary btn-block"')
    .replace(/<div\s+style="font-size:\s*12px;\s*color:\s*#666;">/g, '<div class="calc-note">')
    .replace(/<li id="myBookingsNavItem"\s+style="display:\s*none;">/g, '<li id="myBookingsNavItem" class="is-hidden">')
    .replace(/<li id="my-bookings-nav"\s+style="display:\s*none;">/g, '<li id="myBookingsNavItem" class="is-hidden">');

  // Fix 08-search/24 roomTitle ternary in explanation
  if (filePath.includes('24-push-mock-booking.md')) {
    out = out.replace(
      /roomTitle: selectedRoom \? selectedRoom\.title : 'Офис',/g,
      "roomTitle: roomTitle,"
    );
  }

  return out;
}

// Get canonical booking.html from 08-search/13-booking-form-html.md to fix 15-booking-css.md
let bookingHtmlRef = '';
const bookingStepPath = path.join(lessonsDir, '08-search', '13-booking-form-html.md');
if (fs.existsSync(bookingStepPath)) {
  const bTxt = fs.readFileSync(bookingStepPath, 'utf8');
  const m = bTxt.match(/```html:solution\r?\n([\s\S]*?)^```/m);
  if (m) bookingHtmlRef = transformHtml(m[1].trimEnd(), false);
}

let filesUpdated = 0;

for (const dir of fs.readdirSync(lessonsDir).sort()) {
  const lp = path.join(lessonsDir, dir);
  if (!fs.statSync(lp).isDirectory()) continue;
  const isLesson4 = dir === '04-js-dom';

  for (const file of fs.readdirSync(lp).filter(f => f.endsWith('.md')).sort()) {
    const fp = path.join(lp, file);
    const original = fs.readFileSync(fp, 'utf8');
    const bom = original.startsWith('\uFEFF') ? '\uFEFF' : '';
    const content = original.replace(/^\uFEFF/, '');

    const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
    if (!fmMatch) continue;

    let frontMatter = fmMatch[1];
    const body = fmMatch[2];
    const isTheory = /^type:\s*theory/m.test(frontMatter) || dir === '01-intro' || dir === '10-troubleshooting' || file === '10-final-congratulations.md';

    if (file === '20-details-ternary.md') {
      frontMatter = frontMatter.replace(/title:\s*"[^"]*"/, 'title: "Условный рендеринг (if / else)"');
    }

    const firstBlockIdx = body.search(/^```\w+:(start|solution)/m);
    let explanation = (firstBlockIdx === -1 ? body : body.slice(0, firstBlockIdx));
    let codePart = firstBlockIdx === -1 ? '' : body.slice(firstBlockIdx);

    if (!isTheory) {
      explanation = updateExplanation(fp, explanation, isLesson4);
      codePart = codePart.replace(/^```(\w+):(start|solution)\r?\n([\s\S]*?)^```/gm, (_m, lang, variant, code) => {
        let nextCode = code;
        if (lang === 'html') {
          if (dir === '08-search' && file === '15-booking-css.md' && bookingHtmlRef) {
            nextCode = bookingHtmlRef + '\n';
          } else {
            nextCode = transformHtml(code, isLesson4);
          }
        } else if (lang === 'css') {
          // Only inject utility classes from Lesson 3 onward (avoid injecting CSS before CSS exists)
          if (dir !== '02-markup') {
            nextCode = transformCss(code, !isTheory);
            if (!nextCode.endsWith('\n')) nextCode += '\n';
          }
        } else if (lang === 'js') {
          nextCode = transformJs(code, isLesson4);
        }
        return `\`\`\`${lang}:${variant}\n${nextCode}\`\`\``;
      });
    }

    // Preserve trailing newlines in explanation cleanly
    const updated = `${bom}---\n${frontMatter}\n---\n${explanation}${codePart}`;
    if (updated !== original) {
      fs.writeFileSync(fp, updated, 'utf8');
      filesUpdated++;
    }
  }
}

console.log(`Updated ${filesUpdated} lesson files.`);
