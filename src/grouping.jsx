export default function Grouping({ data, jumlahKelompok }) {
  const kelompok = Array.from(
    { length: jumlahKelompok },
    () => []
  );

  data.forEach((item, index) => {
    kelompok[index % jumlahKelompok].push(item);
  });

  return (
    <div>
      {kelompok.map((group, i) => (
        <div key={i} className="card">
          <h3>Kelompok {i + 1}</h3>

          {group.map((nama, idx) => (
            <p key={idx}>{nama}</p>
          ))}
        </div>
      ))}
    </div>
  );
}