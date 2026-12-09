import Card from "./card";

export default function Dashboard() {
  return (
    <div className="container">
      <h2>Data Statistik</h2>

      <div className="card-container">
        <Card title="Jumlah Siswa" value="120" />
        <Card title="Jumlah Guru" value="15" />
        <Card title="Jumlah Kelas" value="6" />
        <Card title="Jurusan" value="3" />
      </div>
    </div>
  );
}