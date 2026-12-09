export default function ActivityCard({ info }) {
  const status = info.durasi >= 2 ? "Aktif" : "Kurang Aktif";

  let warna = "";
  if (status === "Aktif") warna = "green";
  else warna = "red";

  return (
    <div className="card" style={{ borderColor: warna }}>
      <h2>{info.nama}</h2>

      <p><strong>Kelas:</strong> {info.kelas}</p>
      <p><strong>Aktivitas:</strong> {info.aktivitas}</p>
      <p><strong>Durasi:</strong> {info.durasi} jam</p>

      <span style={{ color: warna }}>
        Status: {status}
      </span>
    </div>
  );
}