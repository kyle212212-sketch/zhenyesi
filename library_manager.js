// library_manager.js - 多書庫分類切換與獨立進度管理引擎
(function () {
    if (typeof novelData === "undefined") return;

    // 1. 備份原本的《鎮夜司》作為第一本書
    const defaultBook = {
        id: "zhenyesi",
        title: "《鎮夜司：大梁詭案錄》",
        subtitle: "大梁懸疑熱血長篇",
        category: "古代懸疑・熱血武俠",
        status: "全十一卷完結（共 75 篇）",
        cover: "cover_zhenyesi.webp",
        description: "大梁景泰十七年秋，雨夜紙轎現身奉天京！鎮夜司執律使沈硯攜手首席司命醫蘇晚照，憑重刃『斷水』與金針驗骨之術，層層揭開九州神鼎與十年前朔北十萬大軍失蹤的驚天黑幕。",
        lore: Object.assign({}, typeof loreDictionary !== "undefined" ? loreDictionary : {}),
        chapters: novelData.slice()
    };

    // 2. 彙整所有書籍（鎮夜司 + 所有外掛新書）
    const allBooks = [defaultBook].concat(window.EXTRA_BOOKS || []);
    const bookMap = {};
    allBooks.forEach(b => { bookMap[b.id] = b; });

    let activeBookId = localStorage.getItem("site_active_book") || "zhenyesi";
    if (!bookMap[activeBookId]) activeBookId = "zhenyesi";

    // 站名與各書的頁首／頁尾資訊：切書時同步更新，避免殘留另一本書的資料
    const SITE_NAME = "夜皇書閣";
    const bookChrome = {
        zhenyesi: { leads: "男主角：沈硯 | 女主角：蘇晚照" },
        book2: { leads: "男主角：周澈 | 女主角：林知夏" }
    };

    // 熱度計數：免費計數服務彙總所有訪客的開書次數（每工作階段每本只計一次）
    const HEAT_NS = "yehuangshuge-zhenyesi";
    const heatCache = {};
    function fmtHeat(n) { return n >= 10000 ? (n / 10000).toFixed(1).replace(/\.0$/, "") + "萬" : String(n); }
    function paintHeat(bookId) {
        const el = document.getElementById(`heat-${bookId}`);
        if (el && typeof heatCache[bookId] === "number") el.innerText = `🔥 熱度 ${fmtHeat(heatCache[bookId])}`;
    }
    function fetchHeat(bookId) {
        fetch(`https://abacus.jasoncameron.dev/get/${HEAT_NS}/${bookId}`)
            .then(r => r.json()).then(d => { heatCache[bookId] = (typeof d.value === "number") ? Math.max(0, d.value) : 0; paintHeat(bookId); })
            .catch(() => {});
    }
    function hitHeat(bookId) {
        try {
            if (sessionStorage.getItem(`heat_hit_${bookId}`)) return;
            sessionStorage.setItem(`heat_hit_${bookId}`, "1");
        } catch (e) {}
        fetch(`https://abacus.jasoncameron.dev/hit/${HEAT_NS}/${bookId}`)
            .then(r => r.json()).then(d => { if (typeof d.value === "number") { heatCache[bookId] = d.value; paintHeat(bookId); } })
            .catch(() => {});
    }

    // 章末愛心：免登入按讚，計數彙總所有讀者（同一裝置每章只計一次）
    function renderHeart(index) {
        const article = document.querySelector("#view-reader article");
        if (!article) return;
        let box = document.getElementById("chapterHeart");
        if (!box) {
            box = document.createElement("div");
            box.id = "chapterHeart";
            box.className = "mt-8 pt-6 border-t border-sepia-border/50 dark:border-darkmode-border flex flex-col items-center gap-2 font-sans";
            article.appendChild(box);
        }
        const ch = novelData[index];
        const key = `like-${activeBookId}-${ch ? ch.id : index}`;
        const liked = !!localStorage.getItem(`liked_${key}`);
        box.innerHTML = `
            <button id="heartBtn" class="px-5 py-2.5 rounded-full font-bold text-sm transition ${liked ? "bg-red-500 text-white" : "bg-black/5 dark:bg-white/10 hover:bg-red-500/20"}">
                ${liked ? "❤️ 已按讚" : "🤍 這章好看"} <span id="heartCount"></span>
            </button>
            <span class="text-xs opacity-60">不用登入，點一下給作者一點鼓勵</span>`;
        const paint = n => { const el = document.getElementById("heartCount"); if (el) el.innerText = n > 0 ? `· ${n}` : ""; };
        fetch(`https://abacus.jasoncameron.dev/get/${HEAT_NS}/${key}`)
            .then(r => r.json()).then(d => paint(typeof d.value === "number" ? Math.max(0, d.value) : 0)).catch(() => {});
        document.getElementById("heartBtn").onclick = function () {
            if (localStorage.getItem(`liked_${key}`)) return;
            localStorage.setItem(`liked_${key}`, "1");
            this.className = "px-5 py-2.5 rounded-full font-bold text-sm transition bg-red-500 text-white";
            this.firstChild.textContent = "❤️ 已按讚 ";
            fetch(`https://abacus.jasoncameron.dev/hit/${HEAT_NS}/${key}`)
                .then(r => r.json()).then(d => { if (typeof d.value === "number") paint(d.value); }).catch(() => {});
        };
    }

    function updateBookChrome(book, chapter) {
        if (!book) return;
        document.title = `${SITE_NAME}｜${book.title}`;

        const h1Span = document.querySelector("header h1 span");
        if (h1Span) h1Span.innerText = SITE_NAME;
        const headerBadge = document.querySelector("header h1 span:nth-of-type(2)");
        if (headerBadge) headerBadge.innerText = "傑斯皇原創連載";

        const volBadge = document.querySelector("#view-reader .uppercase");
        if (volBadge && chapter) {
            volBadge.innerText = `${book.subtitle || book.category || ""} • ${chapter.volume || ""}`;
        }

        const leads = (bookChrome[book.id] || {}).leads;
        if (leads) {
            document.querySelectorAll("#view-reader span").forEach(span => {
                if (span.textContent.trim().startsWith("男主角：")) {
                    span.innerHTML = `<i class="fa-regular fa-user mr-1"></i>${leads}`;
                }
            });
        }

        document.querySelectorAll("#view-reader p").forEach(p => {
            if (p.textContent.includes("歡迎前往「讀者留言板」")) {
                p.innerText = "歡迎前往「讀者留言板」留下你的推理猜想、催更下一章，與作者及其他書友互動！";
            }
        });
    }

    // 3. 注入「書庫」UI 按鈕與書庫分頁畫面
    function injectLibraryUI() {
        // 頂部導覽列新增「書庫」按鈕
        const navNotesBtn = document.getElementById("navTab-notes");
        if (navNotesBtn && !document.getElementById("navTab-library")) {
            const libBtn = document.createElement("button");
            libBtn.id = "navTab-library";
            libBtn.onclick = () => switchTab("library");
            libBtn.className = "px-3.5 py-1.5 rounded-lg font-semibold transition-colors border border-sepia-border dark:border-darkmode-border hover:bg-black/5 dark:hover:bg-white/10";
            libBtn.innerHTML = `<i class="fa-solid fa-layer-group mr-1 text-sepia-accent dark:text-amber-400"></i><span>書庫</span>`;
            navNotesBtn.parentNode.insertBefore(libBtn, navNotesBtn);
        }

        // 左側選單最上方新增「作品書庫」按鈕
        const sideReaderBtn = document.getElementById("sideTab-reader");
        if (sideReaderBtn && !document.getElementById("sideTab-library")) {
            const sideLibBtn = document.createElement("button");
            sideLibBtn.id = "sideTab-library";
            sideLibBtn.onclick = () => {
                switchTab("library");
                if (window.innerWidth < 768 && typeof toggleSidebar === "function") toggleSidebar();
            };
            sideLibBtn.className = "w-full text-left px-3 py-2.5 rounded-lg font-medium flex items-center space-x-3 hover:bg-black/10 dark:hover:bg-white/10 transition";
            sideLibBtn.innerHTML = `<i class="fa-solid fa-layer-group w-5 text-sepia-accent dark:text-red-400"></i><span>作品書庫（切換小說）</span>`;
            sideReaderBtn.parentNode.insertBefore(sideLibBtn, sideReaderBtn);
        }

        // 主畫面新增「view-library」區塊
        const mainEl = document.querySelector("main");
        if (mainEl && !document.getElementById("view-library")) {
            const sec = document.createElement("section");
            sec.id = "view-library";
            sec.className = "hidden space-y-6";
            sec.innerHTML = `
                <div class="bg-sepia-card/50 dark:bg-darkmode-card/50 p-6 rounded-xl border border-sepia-border dark:border-darkmode-border">
                    <h2 class="text-2xl font-bold mb-2">原創小說書庫</h2>
                    <p class="text-xs font-sans opacity-70">依書名分類收錄所有原創作品，每本書皆獨立記憶閱讀進度與書籤。</p>
                </div>
                <div id="libraryGrid" class="grid grid-cols-1 md:grid-cols-2 gap-5"></div>
            `;
            mainEl.insertBefore(sec, mainEl.firstChild);
        }
        renderLibraryCards();
    }

    // 4. 渲染書庫卡片
    function renderLibraryCards() {
        const grid = document.getElementById("libraryGrid");
        if (!grid) return;
        grid.innerHTML = "";

        allBooks.forEach(book => {
            const isCurrent = book.id === activeBookId;
            const savedCh = parseInt(localStorage.getItem(`book_last_ch_${book.id}`));
            const progressText = (!isNaN(savedCh) && book.chapters[savedCh])
                ? `上次讀到：${book.chapters[savedCh].title}`
                : `共 ${book.chapters.length} 篇`;

            const card = document.createElement("div");
            card.className = `p-6 rounded-xl border transition cursor-pointer flex flex-col justify-between space-y-4 ${
                isCurrent
                    ? "bg-sepia-card/80 dark:bg-darkmode-card/90 border-sepia-accent dark:border-red-500 shadow-md ring-1 ring-sepia-accent/40 dark:ring-red-500/40"
                    : "bg-sepia-card/40 dark:bg-darkmode-card/40 border-sepia-border dark:border-darkmode-border hover:border-sepia-accent dark:hover:border-red-500"
            }`;
            card.onclick = () => window.selectBook(book.id);
            const coverHtml = book.cover
                ? `
                    <div class="w-24 sm:w-28 shrink-0 aspect-[2/3] rounded-lg overflow-hidden border border-sepia-border dark:border-darkmode-border bg-black/10">
                        <img src="${book.cover}" alt="${book.title} 封面" class="w-full h-full object-cover" onerror="this.parentElement.style.display='none'">
                    </div>
                `
                : "";

            card.innerHTML = `
                <div class="flex gap-4 items-start">
                    ${coverHtml}
                    <div class="space-y-2.5 min-w-0 flex-1">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <span class="text-xs font-sans px-2.5 py-0.5 rounded bg-sepia-accent/10 text-sepia-accent dark:bg-red-500/20 dark:text-red-300 font-semibold">${book.category}</span>
                            <span class="text-xs font-sans opacity-75">${book.status}</span>
                            <span id="heat-${book.id}" class="text-xs font-sans font-semibold text-orange-600 dark:text-orange-400"></span>
                        </div>
                        <h3 class="text-lg sm:text-xl font-black tracking-wide text-sepia-accent dark:text-red-400 leading-snug">${book.title}</h3>
                        <p class="text-sm opacity-85 leading-relaxed line-clamp-3">${book.description}</p>
                    </div>
                </div>
                <div class="pt-3 border-t border-sepia-border/50 dark:border-darkmode-border flex items-center justify-between text-xs font-sans">
                    <span class="opacity-75 truncate max-w-[65%]">${progressText}</span>
                    <span class="px-3 py-1.5 rounded-lg font-bold ${
                        isCurrent
                            ? "bg-sepia-accent text-white dark:bg-red-600"
                            : "bg-black/10 dark:bg-white/10"
                    }">
                        ${isCurrent ? "閱讀中" : "切換閱讀"} <i class="fa-solid fa-arrow-right ml-1"></i>
                    </span>
                </div>
            `;
            grid.appendChild(card);
        });
        allBooks.forEach(book => { paintHeat(book.id); fetchHeat(book.id); });
    }

    // 4.5 人物與設定／分卷伏筆：依目前書籍渲染（無資料的書還原站上原版面）
    const origCharactersHTML = (document.getElementById("view-characters") || {}).innerHTML;
    const origOutlineHTML = (document.getElementById("view-outline") || {}).innerHTML;
    function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
    function renderBookExtras(book) {
        const cView = document.getElementById("view-characters");
        const oView = document.getElementById("view-outline");
        if (cView) {
            if (book.characters && book.characters.length) {
                const cards = book.characters.map(c => `
                        <div class="bg-sepia-card/40 dark:bg-darkmode-card/40 p-5 rounded-xl border border-sepia-border dark:border-darkmode-border space-y-2">
                            <div class="flex justify-between items-start">
                                <h4 class="text-lg font-bold text-sepia-accent dark:text-red-400">${esc(c.name)}</h4>
                                ${c.badge ? `<span class="px-2 py-0.5 bg-red-900/10 text-red-700 dark:text-red-300 rounded text-xs font-sans">${esc(c.badge)}</span>` : ""}
                            </div>
                            ${c.meta ? `<p class="text-xs font-sans opacity-70">${esc(c.meta)}</p>` : ""}
                            <p class="text-sm opacity-90 leading-relaxed">${esc(c.desc)}</p>
                        </div>`).join("");
                const world = (book.worldview || []).map(w => `
                        <div>
                            <h4 class="font-bold text-base text-sepia-accent dark:text-red-400">${esc(w.title)}</h4>
                            <p class="opacity-90">${esc(w.desc)}</p>
                        </div>`).join("");
                cView.innerHTML = `
                <div class="bg-sepia-card/50 dark:bg-darkmode-card/50 p-6 rounded-xl border border-sepia-border dark:border-darkmode-border">
                    <h2 class="text-2xl font-bold mb-2">人物與世界觀檔案庫</h2>
                    <p class="text-xs font-sans opacity-70">${esc(book.title)}人物檔案與世界觀設定（隨連載更新）</p>
                </div>
                <div>
                    <h3 class="text-xl font-bold border-l-4 border-sepia-accent dark:border-red-500 pl-3 mb-4">核心主角群與配角</h3>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">${cards}
                    </div>
                </div>
                ${world ? `<div>
                    <h3 class="text-xl font-bold border-l-4 border-sepia-accent dark:border-red-500 pl-3 mb-4">世界觀設定</h3>
                    <div class="bg-sepia-card/40 dark:bg-darkmode-card/40 p-5 rounded-xl border border-sepia-border dark:border-darkmode-border space-y-4 text-sm">${world}
                    </div>
                </div>` : ""}`;
            } else if (origCharactersHTML) {
                cView.innerHTML = origCharactersHTML;
            }
        }
        if (oView) {
            if (book.outline && book.outline.length) {
                const vols = book.outline.map(v => `
                    <div class="bg-sepia-card/30 dark:bg-darkmode-card/30 p-5 rounded-xl border border-sepia-border dark:border-darkmode-border">
                        <div class="flex justify-between items-center mb-2">
                            <h3 class="text-lg font-bold text-sepia-accent dark:text-red-400">${esc(v.title)}</h3>
                            ${v.badge ? `<span class="text-xs font-sans px-2 py-1 bg-amber-800/15 text-amber-800 dark:text-amber-300 rounded font-semibold">${esc(v.badge)}</span>` : ""}
                        </div>
                        <p class="text-sm opacity-90 leading-relaxed">${esc(v.desc)}</p>
                    </div>`).join("");
                const fores = (book.foreshadowing || []).map(f => `
                    <div class="bg-sepia-card/30 dark:bg-darkmode-card/30 p-5 rounded-xl border border-sepia-border dark:border-darkmode-border">
                        <div class="flex justify-between items-center mb-2">
                            <h3 class="text-lg font-bold text-sepia-accent dark:text-red-400">${esc(f.title)}</h3>
                            <span class="text-xs font-sans px-2 py-1 bg-amber-800/15 text-amber-800 dark:text-amber-300 rounded font-semibold">${esc(f.status)}</span>
                        </div>
                        <p class="text-sm opacity-90 leading-relaxed">${esc(f.desc)}</p>
                    </div>`).join("");
                oView.innerHTML = `
                <div class="bg-sepia-card/50 dark:bg-darkmode-card/50 p-6 rounded-xl border border-sepia-border dark:border-darkmode-border">
                    <h2 class="text-2xl font-bold mb-2">長篇連載分卷與伏筆藍圖</h2>
                    <p class="text-xs font-sans opacity-70">${esc(book.title)}分卷規劃（規劃中卷別未定案）與伏筆回收狀態</p>
                </div>
                <div class="space-y-4">${vols}
                </div>
                ${fores ? `<div>
                    <h3 class="text-xl font-bold border-l-4 border-sepia-accent dark:border-red-500 pl-3 mb-4">伏筆線清單</h3>
                    <div class="space-y-4">${fores}
                    </div>
                </div>` : ""}`;
            } else if (origOutlineHTML) {
                oView.innerHTML = origOutlineHTML;
            }
        }
    }

    // 5. 核心功能：切換書籍
    window.selectBook = function (bookId, autoSwitchToReader = true) {
        const book = bookMap[bookId];
        if (!book) return;

        if (typeof stopTTS === "function") stopTTS();

        activeBookId = bookId;
        localStorage.setItem("site_active_book", bookId);

        // 替換全域 novelData（原地修改以相容 const）
        novelData.length = 0;
        book.chapters.forEach(ch => novelData.push(ch));

        // 替換全域 loreDictionary
        if (typeof loreDictionary !== "undefined") {
            Object.keys(loreDictionary).forEach(k => delete loreDictionary[k]);
            Object.assign(loreDictionary, book.lore || {});
        }

        // 重設左側分卷展開狀態（預設展開最後一卷）
        if (typeof expandedVolumes !== "undefined") {
            Object.keys(expandedVolumes).forEach(k => delete expandedVolumes[k]);
            const vols = [...new Set(book.chapters.map(c => c.volume))];
            vols.forEach((v, i) => {
                expandedVolumes[v] = (i === vols.length - 1);
            });
        }

        // 更新站名、網頁標題與閱讀器頁首／頁尾（章節徽章在 loadChapter 後補上）
        updateBookChrome(book);
        renderBookExtras(book);

        // 更新目錄副標題
        const tocSub = document.querySelector("#view-toc p");
        if (tocSub) tocSub.innerText = `${book.title}（共 ${book.chapters.length} 篇）`;

        // 讀取本書獨立的書籤與上次閱讀章節
        const savedBm = localStorage.getItem(`book_bookmark_${bookId}`);
        savedBookmarkIndex = (savedBm !== null && !isNaN(parseInt(savedBm))) ? parseInt(savedBm) : null;

        const savedCh = localStorage.getItem(`book_last_ch_${bookId}`);
        let startIdx = (savedCh !== null && !isNaN(parseInt(savedCh))) ? parseInt(savedCh) : 0;
        if (startIdx >= novelData.length) startIdx = 0;

        renderSidebar();
        renderToc();
        loadChapter(startIdx, true);
        updateBookmarkUI();
        renderLibraryCards();

        if (autoSwitchToReader) {
            hitHeat(bookId);
            switchTab("reader");
        }
    };

    // 6. 包裝原本的函式，讓切換分頁與存檔支援多書庫
    const origSwitchTab = window.switchTab;
    window.switchTab = function (tabId) {
        const libView = document.getElementById("view-library");
        const navLib = document.getElementById("navTab-library");
        const sideLib = document.getElementById("sideTab-library");

        if (tabId === "library") {
            ["reader", "toc", "characters", "outline", "notes"].forEach(v => {
                const el = document.getElementById(`view-${v}`);
                if (el) el.classList.add("hidden");
                const sb = document.getElementById(`sideTab-${v}`);
                if (sb) sb.className = "w-full text-left px-3 py-2.5 rounded-lg font-medium flex items-center space-x-3 hover:bg-black/10 dark:hover:bg-white/10 transition";
            });
            if (libView) libView.classList.remove("hidden");
            if (sideLib) sideLib.className = "w-full text-left px-3 py-2.5 rounded-lg font-bold flex items-center space-x-3 bg-black/10 dark:bg-white/15 transition";
            if (navLib) navLib.className = "px-3.5 py-1.5 rounded-lg font-semibold transition-colors bg-sepia-accent text-white dark:bg-red-600 shadow-sm";
            const navReader = document.getElementById("navTab-reader");
            const navNotes = document.getElementById("navTab-notes");
            if (navReader) navReader.className = "px-3.5 py-1.5 rounded-lg font-semibold transition-colors border border-sepia-border dark:border-darkmode-border hover:bg-black/5 dark:hover:bg-white/10";
            if (navNotes) navNotes.className = "relative px-3.5 py-1.5 rounded-lg font-semibold transition-colors border border-sepia-border dark:border-darkmode-border hover:bg-black/5 dark:hover:bg-white/10";
            renderLibraryCards();
            window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
            if (libView) libView.classList.add("hidden");
            if (sideLib) sideLib.className = "w-full text-left px-3 py-2.5 rounded-lg font-medium flex items-center space-x-3 hover:bg-black/10 dark:hover:bg-white/10 transition";
            if (navLib) navLib.className = "px-3.5 py-1.5 rounded-lg font-semibold transition-colors border border-sepia-border dark:border-darkmode-border hover:bg-black/5 dark:hover:bg-white/10";
            if (origSwitchTab) origSwitchTab(tabId);
        }
    };

    const origLoadChapter = window.loadChapter;
    window.loadChapter = function (index, resetScroll = true) {
        if (origLoadChapter) origLoadChapter(index, resetScroll);
        // 原本的 loadChapter 會把徽章寫死成《鎮夜司》的副標，這裡依目前的書覆寫回來
        updateBookChrome(bookMap[activeBookId], novelData[index]);
        renderHeart(index);
        localStorage.setItem(`book_last_ch_${activeBookId}`, index);
    };

    const origToggleBookmark = window.toggleBookmark;
    window.toggleBookmark = function () {
        if (origToggleBookmark) origToggleBookmark();
        if (savedBookmarkIndex === null) {
            localStorage.removeItem(`book_bookmark_${activeBookId}`);
        } else {
            localStorage.setItem(`book_bookmark_${activeBookId}`, savedBookmarkIndex);
        }
    };

    // 7. 網頁載入完成後初始化書庫並還原上次閱讀的書籍
    const origOnload = window.onload;
    window.onload = function () {
        if (origOnload) origOnload();
        injectLibraryUI();
        const bookParam = new URLSearchParams(location.search).get("book");
        if (bookParam && bookMap[bookParam]) {
            window.selectBook(bookParam, true);
            return;
        }
        const isFirstVisit = !localStorage.getItem("site_active_book")
            && !localStorage.getItem("book_last_ch_zhenyesi")
            && !localStorage.getItem("book_last_ch_book2");
        if (isFirstVisit) {
            window.switchTab("library");
        } else if (activeBookId !== "zhenyesi") {
            window.selectBook(activeBookId, false);
        } else {
            const idx = (typeof currentChapterIndex !== "undefined") ? currentChapterIndex : 0;
            updateBookChrome(defaultBook, novelData[idx]);
        }
    };
})();
