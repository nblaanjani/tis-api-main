require('dotenv').config()
const express = require('express')
const fs = require('fs')

const app = express()
const PORT = process.env.PORT || 3000

app.use(express.json())

// ================= DATABASE =================
const DB_FILE = 'data.json'

// buat file jika belum ada
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify([]))
}

// baca data
function readData() {
  return JSON.parse(fs.readFileSync(DB_FILE))
}

// tulis data
function writeData(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2))
}

// ================= ANALISIS =================
function analyzeText(description) {
  const text = description.toLowerCase()

  let category = 'lain-lain'
  let amount = 0
  let advice = ''

  if (text.includes('makan')) category = 'makanan'
  else if (text.includes('bensin')) category = 'transport'
  else if (text.includes('listrik')) category = 'tagihan'
  else if (text.includes('belanja')) category = 'belanja'
  else if (text.includes('ngopi')) category = 'hiburan'

  const angka = text.match(/\d+/)
  if (angka) amount = parseInt(angka[0])

  if (amount > 50000) {
    advice = 'Pengeluaran cukup besar, pertimbangkan untuk mengurangi.'
  } else if (amount >= 10000) {
    advice = 'Pengeluaran masih wajar, tetap terkontrol.'
  } else {
    advice = 'Pengeluaran kecil, sudah cukup hemat.'
  }

  return { category, amount, advice }
}

// ================= SUMMARY =================
function getSummary(data) {
  let totalAmount = 0
  const categoryMap = {}

  data.forEach(item => {
    totalAmount += Number(item.amount)

    if (!categoryMap[item.category]) {
      categoryMap[item.category] = 0
    }

    categoryMap[item.category] += Number(item.amount)
  })

  return {
    total_transaction: data.length,
    total_amount: totalAmount,
    by_category: categoryMap
  }
}

// ================= ENDPOINT =================

// root
app.get('/', (req, res) => {
  res.send('API AI Agent berjalan')
})

// analyze + simpan
app.post('/analyze', (req, res) => {
  const { description } = req.body

  if (!description) {
    return res.status(400).json({
      message: 'description wajib diisi'
    })
  }

  const result = analyzeText(description)

  const newData = {
    id: Date.now(),
    date: new Date().toLocaleString(),
    description,
    category: result.category,
    amount: result.amount,
    advice: result.advice
  }

  const data = readData()
  data.push(newData)
  writeData(data)

  res.json({
    status: 'success',
    data: newData
  })
})

// history
app.get('/history', (req, res) => {
  const data = readData()

  res.json({
    total: data.length,
    data
  })
})

// 🔥 SUMMARY (PASTIKAN INI ADA)
app.get('/summary', (req, res) => {
  try {
    const data = readData()
    const summary = getSummary(data)

    res.json({
      status: 'success',
      summary
    })
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message
    })
  }
})

// ================= RUN =================
app.listen(PORT, () => {
  console.log(`Server running di http://localhost:${PORT}`)
})