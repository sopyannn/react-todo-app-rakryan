app.get('/api/siswa', (req, res) => {
    db.query(perintahSQL, (err, hasil) => {
        res.json(hasil);
    });
});

app.post('/api/siswa', (req, res) => {
    const namaSiswa = req.body.nama;
    const kelasSiswa = req.body.kelas;
    const alamatSiswa = req.body.alamat;

    const perintahSql = "INSERT INTO siswa (nama, kelas, alamat) VALUES (?, ?, ?)";

    db.query(perintahSql, [namaSiswa, kelasSiswa, alamatSiswa], (err, hasil) => {
        if (err) {
            console.log("gagal menyimpan pesanan", err);
            res.status(500).json({ pesan: "Terjadi kesalahan sistem" });
        } else {
            res.json({ pesan: "Hore! Data siswa berhasil ditambahkan." });
        }
    });
});

app.listen(8000, () => {
    console.log("Pelayan sudah siap menerima pesanan di http://localhost:8000 ");
});