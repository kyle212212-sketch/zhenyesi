// book_2.js - 第二部小說範本（未來新增第三部，複製此檔改名為 book_3.js 即可）
window.EXTRA_BOOKS = window.EXTRA_BOOKS || [];

window.EXTRA_BOOKS.push({
    id: "book2", // 每本書的英文代號（不可重複，用來分開記憶閱讀進度）
    title: "《未命名新作：第二部籌備中》",
    subtitle: "全新世界觀 • 籌備連載中",
    category: "原創長篇・新坑籌備",
    status: "籌備中（試閱版）",
    cover: "cover_book2.webp",
    description: "這裡放第二部小說的故事簡介。目前為書庫功能測試範本，等靈感確定後，直接修改 book_2.js 即可正式上架！",
    // 本書專屬的名詞解釋（若不需要可留空 {}）
    lore: {
        "測試名詞": "【範例典故】這本書專屬的設定說明，點擊正文中的虛線關鍵字就會彈出。"
    },
    // 本書章節列表
    chapters: [
        {
            id: 0,
            volume: "第一卷：序幕",
            title: "序章：全新旅程（範本測試）",
            wordCount: "180 字",
            summary: "第二部小說的測試章節，用來確認書庫切換與獨立書籤功能是否正常運作。",
            content: `
                <p>恭喜！如果你看得到這段文字，代表你的小說網站已經成功升級為「多書庫版本」了。</p>
                <p>這本書的閱讀進度、手動書籤與<span class="lore-term" onclick="showLore('測試名詞', this)">測試名詞</span>解釋，都與《鎮夜司：大梁詭案錄》完全獨立，不會互相干擾。</p>
                <p>等你決定好第二部小說的書名與大綱，隨時把新寫好的章節貼進 <strong>book_2.js</strong> 裡，就能直接上架給讀者看囉！</p>
            `
        }
    ]
});
