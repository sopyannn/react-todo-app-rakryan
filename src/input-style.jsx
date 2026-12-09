import React, { useState } from 'react'; // Kode untuk import react dan hook

// Fungsi untuk membuat komponen Styling
function Styling() {

    // Kode untuk menyimpan value dari input
    const [inputBackground, setInputBackground] = useState("");
    const [inputTextColor, setInputTextColor] = useState("");

    // kode untuk membuat arrow function handle change
    const handleChangeBackground = (e) => {
        setInputBackground(e.target.value);
        
    }

    const handleChangeTextColor = (e) => {
        setInputTextColor(e.target.value);
    }

    return (
        <div>
            {/* atribut style menerima value dari input */}
            <p style={{ background: inputBackground, color: inputTextColor}}>
                Background dan text ini berubah warna berdasarkan input
            </p>

            {/* value diambil dari elemen dan disimpan ke dalam variabel*/}
            <label>Background</label>
            <input type="text" value={inputBackground} onChange={handleChangeBackground} />
            <br />
            <label>Text Color</label>
            <input type="text" value={inputTextColor} onChange={handleChangeTextColor} />

        </div>
    );


}

export default Styling;