getEditBuku: async (req, res) => {
    try {
        const bukuId = req.params.id;
        const buku = await Buku.findById(bukuId);
        res.render('formEditBuku', { buku });
    } catch (error) {
        console.error("Error fetching book:", error);
        res.status(500).send("Internal Server Error");
    }
}