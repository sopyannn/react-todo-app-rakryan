import React from "react";

function Page({ current }) {
  const content = {
    home: "Ini halaman home",
    about: "Ini halaman about",
    notfound: "Halaman tidak ditemukan",
  };

  return (
    <div className="page-card">
      {content[current]}
    </div>
  );
}

export default Page;