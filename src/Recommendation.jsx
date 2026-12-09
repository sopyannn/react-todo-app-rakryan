export default function Recommendation({ data }) {
  let saran = "";
  let kategori = "";

  if (data.nilai < 70) {
    saran = "Perlu banyak latihan dasar";
    kategori = "rendah";
  } else if (data.nilai < 85) {
    saran = `Fokus memperdalam ${data.minat}`;
    kategori = "sedang";
  } else {
    saran = "Siap mengikuti project lanjutan";
    kategori = "tinggi";
  }

  return (
    <div className={`card ${kategori}`}>
      <h2>{data.nama}</h2>
      <p>Nilai: {data.nilai}</p>
      <p>Minat: {data.minat}</p>
      <p className="saran">{saran}</p>
    </div>
  );
}