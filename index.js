const { Telegraf } = require("telegraf");
const fs = require("fs");

const bot = new Telegraf(process.env.BOT_TOKEN);

// GANTI DENGAN ID TELEGRAM KAMU
const OWNER_ID = 7021210744;

const DATA_FILE = "./groups.json";

/* ================= LOAD & SAVE DATA ================= */

function loadGroups() {
    try {
        if (fs.existsSync(DATA_FILE)) {
            return JSON.parse(fs.readFileSync(DATA_FILE));
        }
    } catch (e) {
        console.log("Load error", e);
    }
    return [];
}

function saveGroups(groups) {
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(groups, null, 2));
    } catch (e) {
        console.log("Save error", e);
    }
}

let groups = loadGroups();

/* ================= COMMAND ================= */

// Start / Help
bot.command("start", (ctx) => {
    ctx.reply(`🤖 *BOT TEBAR LINK (JPM)*

📌 *Perintah untuk Owner:*
!jpm <pesan> <jeda>

📌 *Contoh:*
!jpm Halo semua ada promo menarik 5

📌 *Fitur:*
• Kirim pesan ke semua grup yang tersimpan
• Jeda antar grup (detik)
• Hanya owner yang bisa pakai

📌 *Cara menyimpan grup:*
Tambahkan bot ke grup, lalu kirim /savegroup

📌 *Lihat daftar grup:*
/daftargrup

📌 *Hapus grup:*
/hapusgrup <chat_id>

📌 *Hapus semua grup:*
/hapussemua`, { parse_mode: "Markdown" });
});

// Save group (otomatis saat bot ditambahkan ke grup)
bot.command("savegroup", (ctx) => {
    if (ctx.from.id !== OWNER_ID) {
        return ctx.reply("❌ Perintah ini hanya untuk owner.");
    }
    
    const chatId = ctx.chat.id;
    const chatTitle = ctx.chat.title || "Private Group";
    
    if (ctx.chat.type === "private") {
        return ctx.reply("❌ Perintah ini hanya bisa digunakan di dalam grup.");
    }
    
    const alreadyExists = groups.some(g => g.id === chatId);
    if (alreadyExists) {
        return ctx.reply(`❌ Grup *${chatTitle}* sudah tersimpan.`, { parse_mode: "Markdown" });
    }
    
    groups.push({
        id: chatId,
        title: chatTitle,
        savedAt: new Date().toISOString()
    });
    saveGroups(groups);
    
    ctx.reply(`✅ Grup *${chatTitle}* berhasil disimpan.\n\nTotal grup: ${groups.length}`, { parse_mode: "Markdown" });
});

// Daftar grup
bot.command("daftargrup", (ctx) => {
    if (ctx.from.id !== OWNER_ID) return ctx.reply("❌ Perintah ini hanya untuk owner.");
    
    if (groups.length === 0) {
        return ctx.reply("📭 Belum ada grup yang tersimpan.");
    }
    
    let msg = "📋 *DAFTAR GRUP TERSIMPAN*\n\n";
    groups.forEach((g, i) => {
        msg += `${i + 1}. ${g.title}\n   ID: \`${g.id}\`\n`;
    });
    msg += `\nTotal: ${groups.length} grup`;
    
    ctx.reply(msg, { parse_mode: "Markdown" });
});

// Hapus grup by ID
bot.command("hapusgrup", (ctx) => {
    if (ctx.from.id !== OWNER_ID) return ctx.reply("❌ Perintah ini hanya untuk owner.");
    
    const args = ctx.message.text.split(" ");
    const chatId = parseInt(args[1]);
    
    if (!chatId) {
        return ctx.reply("Format: /hapusgrup <chat_id>\n\nContoh: /hapusgrup -1001234567890");
    }
    
    const index = groups.findIndex(g => g.id === chatId);
    if (index === -1) {
        return ctx.reply(`❌ Grup dengan ID ${chatId} tidak ditemukan.`);
    }
    
    const removed = groups.splice(index, 1)[0];
    saveGroups(groups);
    
    ctx.reply(`✅ Grup *${removed.title}* berhasil dihapus.\n\nTotal grup sekarang: ${groups.length}`, { parse_mode: "Markdown" });
});

// Hapus semua grup
bot.command("hapussemua", (ctx) => {
    if (ctx.from.id !== OWNER_ID) return ctx.reply("❌ Perintah ini hanya untuk owner.");
    
    groups = [];
    saveGroups(groups);
    
    ctx.reply("✅ Semua grup berhasil dihapus.");
});

// JPM - Join Private Message (Tebar link)
bot.command("jpm", async (ctx) => {
    if (ctx.from.id !== OWNER_ID) {
        return ctx.reply("❌ Perintah ini hanya untuk owner.");
    }
    
    const text = ctx.message.text;
    const args = text.split(" ");
    
    // Ambil pesan dan jeda
    let delay = 3; // default 3 detik
    let pesan = "";
    
    // Cek apakah ada angka di akhir (jeda)
    const lastArg = args[args.length - 1];
    if (!isNaN(parseInt(lastArg))) {
        delay = parseInt(lastArg);
        pesan = args.slice(1, -1).join(" ");
    } else {
        pesan = args.slice(1).join(" ");
    }
    
    if (!pesan) {
        return ctx.reply("Format: !jpm <pesan> <jeda_detik>\n\nContoh: !jpm Halo semua ada promo 5\n\nJeda default: 3 detik");
    }
    
    if (groups.length === 0) {
        return ctx.reply("📭 Belum ada grup yang tersimpan.\n\nTambahkan bot ke grup lalu kirim /savegroup");
    }
    
    await ctx.reply(`🚀 *Memulai tebar pesan...*\n\n📝 Pesan: ${pesan}\n⏱️ Jeda: ${delay} detik\n📊 Total grup: ${groups.length}\n\nProses akan dimulai dalam 3 detik.`, { parse_mode: "Markdown" });
    
    await new Promise(r => setTimeout(r, 3000));
    
    let success = 0;
    let failed = 0;
    let errors = [];
    
    for (let i = 0; i < groups.length; i++) {
        const group = groups[i];
        
        try {
            await bot.telegram.sendMessage(group.id, pesan);
            success++;
            console.log(`✅ [${i+1}/${groups.length}] ${group.title}`);
        } catch (err) {
            failed++;
            errors.push(`${group.title}: ${err.description || err.message}`);
            console.log(`❌ [${i+1}/${groups.length}] ${group.title} - Gagal`);
        }
        
        // Jeda sebelum kirim ke grup berikutnya
        if (i < groups.length - 1) {
            await new Promise(r => setTimeout(r, delay * 1000));
        }
    }
    
    let resultMsg = `📊 *HASIL TEBAR PESAN*\n\n✅ Berhasil: ${success} grup\n❌ Gagal: ${failed} grup\n\nTotal grup: ${groups.length}`;
    
    if (errors.length > 0 && errors.length <= 5) {
        resultMsg += `\n\n❌ *Error detail:*\n${errors.join("\n")}`;
    } else if (errors.length > 5) {
        resultMsg += `\n\n❌ *Error:* ${errors.length} grup gagal dikirim (mungkin bot tidak admin atau sudah keluar)`;
    }
    
    await ctx.reply(resultMsg, { parse_mode: "Markdown" });
});

// Command /jpmhelp (alternatif help)
bot.command("jpmhelp", (ctx) => {
    ctx.reply(`📌 *PANDUAN JPM BOT*

1️⃣ *Simpan grup:*
Tambahkan bot ke grup → kirim /savegroup

2️⃣ *Tebar pesan:*
!jpm <pesan> <jeda>
Contoh: !jpm Halo semua 5

3️⃣ *Lihat daftar grup:*
/daftargrup

4️⃣ *Hapus grup:*
/hapusgrup <chat_id>

5️⃣ *Hapus semua:*
/hapussemua

⚠️ *Catatan:*
• Jeda minimal 3 detik (rekomendasi 5-10 detik)
• Bot harus menjadi admin di grup
• Jangan spam terlalu cepat, bisa kena banned`, { parse_mode: "Markdown" });
});

/* ================= AUTO SAVE GROUP BOT JOIN ================= */

bot.on("new_chat_members", async (ctx) => {
    const newMember = ctx.message.new_chat_members.find(m => m.id === ctx.botInfo.id);
    
    if (newMember && ctx.from.id === OWNER_ID) {
        const chatId = ctx.chat.id;
        const chatTitle = ctx.chat.title || "Private Group";
        
        const alreadyExists = groups.some(g => g.id === chatId);
        if (!alreadyExists) {
            groups.push({
                id: chatId,
                title: chatTitle,
                savedAt: new Date().toISOString()
            });
            saveGroups(groups);
            
            await ctx.reply(`✅ Bot ditambahkan ke grup *${chatTitle}*.\nGrup otomatis tersimpan.\n\nTotal grup: ${groups.length}`, { parse_mode: "Markdown" });
        }
    }
});

// Error handler
bot.catch((err, ctx) => {
    console.error("Error:", err);
    ctx.reply("❌ Terjadi kesalahan. Coba lagi nanti.");
});

/* ================= START BOT ================= */

bot.launch().then(() => {
    console.log("✅ Bot JPM Aktif!");
    console.log(`👑 Owner ID: ${OWNER_ID}`);
    console.log(`📊 Grup tersimpan: ${groups.length}`);
});

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));