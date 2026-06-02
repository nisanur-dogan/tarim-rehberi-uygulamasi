const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const cors = require("cors");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());


// SQLite bağlantısı
const db = new sqlite3.Database("./database.db", (err) => {
  if (err) {
    console.error("DB hata:", err.message);
  } else {
    console.log("SQLite veritabanı bağlandı");
  }
});


// Tablo oluştur
db.run(`
  CREATE TABLE IF NOT EXISTS sehirler (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ad TEXT
  )
`);
// ÜRÜNLER TABLOSU
db.run(`
  CREATE TABLE IF NOT EXISTS urunler (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ad TEXT NOT NULL,
    sehir_id INTEGER,
    FOREIGN KEY (sehir_id) REFERENCES sehirler(id)
  )
`);
// TARIM BILGISI TABLOSU
db.run(`
  CREATE TABLE IF NOT EXISTS tarim_bilgisi (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sehir_id INTEGER,
    toprak_tipi TEXT,
    iklim TEXT,
    yagis TEXT,
    sulama TEXT,
    aciklama TEXT,
    FOREIGN KEY (sehir_id) REFERENCES sehirler(id)
  )
`);



// 🔹 ŞEHİRLERİ GET BÜTÜN
app.get("/sehirler", (req, res) => {
  db.all("SELECT * FROM sehirler", (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows);
    }
  });
});
// ŞEHRE GÖRE ÜRÜNLER
app.get("/urunler/:sehirId", (req, res) => {
  const sehirId = req.params.sehirId;

  db.all(
      "SELECT * FROM urunler WHERE sehir_id = ?",
      [sehirId],
      (err, rows) => {
        if (err) {
          return res.status(500).json({ hata: err.message });
        }
        res.json(rows);
      }
  );
});
// TÜM ÜRÜNLER
app.get("/urunler", (req, res) => {
  db.all("SELECT * FROM urunler", [], (err, rows) => {
    if (err) {
      return res.status(500).json({ hata: err.message });
    }
    res.json(rows);
  });
});
// SEHRE GORE TARIM BILGISI
app.get("/tarim/:sehirId", (req, res) => {
  const { sehirId } = req.params;

  db.get(
      "SELECT * FROM tarim_bilgisi WHERE sehir_id = ?",
      [sehirId],
      (err, row) => {
        if (err) {
          return res.status(500).json({ hata: err.message });
        }
        res.json(row);
      }
  );
});



// 🔹 ŞEHİR EKLE (POST)
app.post("/sehirler", (req, res) => {
  const { ad } = req.body;

  if (!ad) {
    return res.status(400).json({ error: "Şehir adı gerekli" });
  }

  db.run(
      "INSERT INTO sehirler (ad) VALUES (?)",
      [ad],
      function (err) {
        if (err) {
          res.status(500).json({ error: err.message });
        } else {
          res.json({
            id: this.lastID,
            ad,
          });
        }
      }
  );
});
// ÜRÜN EKLE
app.post("/urunler", (req, res) => {
  const { ad, sehir_id } = req.body;

  if (!ad || !sehir_id) {
    return res.status(400).json({ hata: "ad ve sehir_id zorunlu" });
  }

  db.run(
      "INSERT INTO urunler (ad, sehir_id) VALUES (?, ?)",
      [ad, sehir_id],
      function (err) {
        if (err) {
          return res.status(500).json({ hata: err.message });
        }
        res.json({ id: this.lastID, ad, sehir_id });
      }
  );
});
// TARIM BILGISI EKLE
app.post("/tarim", (req, res) => {
  const { sehir_id, toprak_tipi, iklim, yagis, sulama, aciklama } = req.body;

  db.run(
      `
    INSERT INTO tarim_bilgisi 
    (sehir_id, toprak_tipi, iklim, yagis, sulama, aciklama)
    VALUES (?, ?, ?, ?, ?, ?)
    `,
      [sehir_id, toprak_tipi, iklim, yagis, sulama, aciklama],
      function (err) {
        if (err) {
          return res.status(500).json({ hata: err.message });
        }
        res.json({ id: this.lastID });
      }
  );
});
// TARIM BILGISI GUNCELLE
app.put("/tarim/:sehirId", (req, res) => {
  const { sehirId } = req.params;
  const { toprak_tipi, iklim, yagis, sulama, aciklama } = req.body;

  db.run(
      `
    UPDATE tarim_bilgisi
    SET
      toprak_tipi = ?,
      iklim = ?,
      yagis = ?,
      sulama = ?,
      aciklama = ?
    WHERE sehir_id = ?
    `,
      [toprak_tipi, iklim, yagis, sulama, aciklama, sehirId],
      function (err) {
        if (err) {
          return res.status(500).json({ hata: err.message });
        }
        res.json({ guncellendi: this.changes });
      }
  );
});
app.post("/sehir-ekle", (req, res) => {
    const { ad } = req.body;

    db.run(
        "INSERT INTO sehirler (ad) VALUES (?)",
        [ad],
        function (err) {
            if (err) {
                res.status(500).json({ hata: err.message });
            } else {
                res.json({ mesaj: "Şehir eklendi", id: this.lastID });
            }
        }
    );
});
// Şehirleri getir
app.get("/sehirler", (req, res) => {
    db.all("SELECT * FROM sehirler", [], (err, rows) => {
        if (err) return res.status(500).json({ hata: err.message });
        res.json(rows);
    });
});

// Şehir güncelle
app.put("/sehirler/:id", (req, res) => {
    const { id } = req.params;
    const { ad } = req.body;

    if (!ad || ad.trim() === "") {
        return res.status(400).json({ hata: "Şehir adı boş olamaz" });
    }

    db.run(
        "UPDATE sehirler SET ad = ? WHERE id = ?",
        [ad.trim(), id],
        function (err) {
            if (err) return res.status(500).json({ hata: err.message });
            if (this.changes === 0) return res.status(404).json({ hata: "Şehir bulunamadı" });
            res.json({ mesaj: "Şehir güncellendi", id });
        }
    );
});

// Şehir sil
app.delete("/sehirler/:id", (req, res) => {
    const { id } = req.params;

    db.run("DELETE FROM sehirler WHERE id = ?", [id], function (err) {
        if (err) return res.status(500).json({ hata: err.message });
        if (this.changes === 0) return res.status(404).json({ hata: "Şehir bulunamadı" });
        res.json({ mesaj: "Şehir silindi", id });
    });
});
// Ürün ekle
app.post("/urunler", (req, res) => {
    const { ad, sehir_id } = req.body;

    if (!ad || ad.trim() === "") {
        return res.status(400).json({ hata: "Ürün adı boş olamaz" });
    }
    if (!sehir_id) {
        return res.status(400).json({ hata: "sehir_id zorunlu" });
    }

    db.run(
        "INSERT INTO urunler (ad, sehir_id) VALUES (?, ?)",
        [ad.trim(), sehir_id],
        function (err) {
            if (err) return res.status(500).json({ hata: err.message });
            res.json({ mesaj: "Ürün eklendi", id: this.lastID });
        }
    );
});



// Server başlat
app.listen(PORT, () => {
  console.log(`Server çalışıyor: http://localhost:${PORT}`);
});
