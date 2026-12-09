const bukuController = require("../controllers/bukuController");
const express = require("express");
const router = express.Router();
const checkSession = require("../middleware/checkSession");
const uploadImage = require("../middleware/uploadImage");

router.get("/", checkSession, bukuController.getDaftarBuku);

router.get("/tambah", checkSession, bukuController.getTambahBuku);

router.get("/edit/:id", checkSession, bukuController.getEditBuku);

router.post("/tambah", checkSession, uploadImage.single("foto"), bukuController.tambahBuku);

module.exports = router;