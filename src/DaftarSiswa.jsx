import React, { useState, useEffect } from 'react';

function DaftarSiswa() {
  // 1. MENYIAPKAN MEJA (State)
  // Kita buat kotak kosong bernama 'siswa' untuk menampung data dari pelayan.
  const [siswa, setSiswa] = useState([]);

  // 2. MEMASANG BEL MEJA OTOMATIS (useEffect)
  // Kode di dalam useEffect ini HANYA akan berjalan SATU KALI saat halaman web baru dibuka.
  useEffect(() => {

    // 3. MEMANGGIL PELAYAN (fetch)
    // Kita panggil pelayan PHP yang ada di alamat ini:
    fetch('http://localhost/api_sekolah/siswa.php')
      .then((jawaban) => {
        // Saat pelayan datang, dia membawa nampan berisi data mentah.
        // Kita minta pelayan mengubah bentuknya jadi JSON agar bisa dibaca React.
        return jawaban.json();
      })

      .then((dataDariPelayan) => {
        // 4. MENARUH DATA KE ATAS MEJA (setSiswa)
        // Setelah datanya jadi JSON, kita masukkan ke dalam kotak 'siswa' (State).
        setSiswa(dataDariPelayan);
      })

      .catch((error) => {
        // Ini kalau pelayannya tersandung atau gagal datang
        console.error("Waduh, gagal memanggil pelayan!", error);
      });

  }, []); // <-- PERHATIKAN KURUNG SIKU KOSONG INI!
  // Kurung siku kosong [] ini sangat penting. Ini artinya: "Bunyikan belnya sekali saja saat aku baru duduk"
  // Kalau ini dihapus, belnya akan berbunyi terus-menerus tanpa henti (Infinite Loop)

  // 5. MENAMPILKAN DATA KE LAYAR (Render)
  return (
    <div style={{ padding: '20px', fontFamily: 'Arial' }}>
      <h2>Daftar Siswa dari Database MySQL 🗄️</h2>

      {/* Menggunakan map() untuk mencetak data satu per satu seperti mesin fotokopi */}
      <table
        border="1"
        cellPadding="10"
        style={{ borderCollapse: 'collapse', width: '100%' }}
      >
        <thead style={{ backgroundColor: '#0d97ba' }}>
          <tr>
            <th>ID</th>
            <th>Nama Siswa</th>
            <th>Kelas</th>
          </tr>
        </thead>

        <tbody>
          {/* Cek apakah data siswa ada isinya? Kalau kosong, tampilkan tulisan Loading */}
          {siswa.length === 0 ? (
            <tr>
              <td colSpan="3" style={{ textAlign: 'center' }}>
                Memuat data dari dapur...
              </td>
            </tr>
          ) : (
            // Kalau data ada, jalankan mesin fotokopi map()
            siswa.map((item) => (
              <tr key={item.id}>
                <td>{item.id}</td>
                <td>{item.nama}</td>
                <td>{item.kelas}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default DaftarSiswa;