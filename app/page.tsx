"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Users,
  Activity,
  Edit,
  QrCode,
  ArrowLeft,
  DollarSign,
  X,
  Settings,
  CreditCard,
  Camera,
  Check,
  Eye,
  EyeOff,
  LogIn,
  LogOut,
  UserPlus,
  AlertTriangle,
  Search,
  Trash2,
  BarChart3,
  Calendar,
  Plus,
  Save,
} from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface Miembro {
  id: string
  codigo: string
  qrCode: string
  dni: string
  nombre: string
  email: string
  telefono: string
  fechaNacimiento: string
  direccion: string
  membresia: string
  tipoMembresia: string
  fechaRegistro: string
  fechaVencimiento: string
  estado: "activo" | "vencido" | "suspendido"
  observaciones: string
  diasPermitidos: string[]
  horariosPermitidos: { inicio: string; fin: string }
}

interface TipoMembresia {
  id: string
  nombre: string
  precio: number
  descripcion: string
  beneficios: string[]
  duracionMinima: number
  duracionMaxima: number
  activo: boolean
  color: string
  popular: boolean
  descuentos: {
    meses3: number
    meses6: number
    meses12: number
  }
  diasPermitidos: string[]
  horariosPermitidos: {
    inicio: string
    fin: string
  }
}

interface CheckIn {
  id: string
  miembroId: string
  miembroNombre: string
  fecha: string
  hora: string
  metodo: "manual" | "qr"
  valido: boolean
  razon?: string
}

interface Pago {
  id: string
  miembroId: string
  miembroNombre: string
  monto: number
  metodoPago: "efectivo" | "yape" | "plin" | "tarjeta"
  fecha: string
  concepto: string
  estado: "completado" | "pendiente"
}

export default function GymManagementSystem() {
  const [currentPage, setCurrentPage] = useState("loading")
  const [activeTab, setActiveTab] = useState("dashboard")
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loginData, setLoginData] = useState({ username: "", password: "" })
  const [attendanceMethod, setAttendanceMethod] = useState<"manual" | "qr" | null>(null)
  const [manualCode, setManualCode] = useState("")
  const [isPageTransitioning, setIsPageTransitioning] = useState(false)
  const [isScanning, setIsScanning] = useState(false)
  const [cameraActive, setCameraActive] = useState(false)
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>("default")
  const [busquedaMiembro, setBusquedaMiembro] = useState("")
  const [filtroEstado, setFiltroEstado] = useState<string>("todos")
  const [filtroMembresia, setFiltroMembresia] = useState<string>("todas")
  const [miembroEditando, setMiembroEditando] = useState<Miembro | null>(null)
  const [membresiaEditando, setMembresiaEditando] = useState<TipoMembresia | null>(null)
  const [miembros, setMiembros] = useState<Miembro[]>([])
  const [tiposMembresia, setTiposMembresia] = useState<TipoMembresia[]>([])
  const [checkIns, setCheckIns] = useState<CheckIn[]>([])
  const [pagos, setPagos] = useState<Pago[]>([])
  const [generatedMemberCode, setGeneratedMemberCode] = useState<string | null>(null)
  const [lastAttendance, setLastAttendance] = useState<{
    miembro: string
    fecha: string
    hora: string
    metodo: string
  } | null>(null)
  const [duplicateAttendanceError, setDuplicateAttendanceError] = useState<{
    miembro: string
    codigo: string
    hora: string
    fecha: string
  } | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedMember, setSelectedMember] = useState<Miembro | null>(null)
  const [paymentMethod, setPaymentMethod] = useState("")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [editingMember, setEditingMember] = useState<Miembro | null>(null)
  const [paymentSearch, setPaymentSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("todos")
  const [editingMembership, setEditingMembership] = useState<TipoMembresia | null>(null)
  const [notifications, setNotifications] = useState<
    Array<{
      id: string
      type: "success" | "error" | "warning" | "info"
      title: string
      message: string
      timestamp: string
      sound?: boolean
    }>
  >([])
  const [nuevoMiembro, setNuevoMiembro] = useState<
    Omit<
      Miembro,
      | "id"
      | "codigo"
      | "fechaRegistro"
      | "estado"
      | "qrCode"
      | "tipoMembresia"
      | "diasPermitidos"
      | "horariosPermitidos"
      | "fechaVencimiento"
    >
  >({
    dni: "",
    nombre: "",
    email: "",
    telefono: "",
    fechaNacimiento: "",
    direccion: "",
    membresia: "",
    observaciones: "",
  })

  // Refs
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Calculate dashboard statistics
  const miembrosActivos = miembros.filter((m) => m.estado === "activo").length
  const miembrosVencidos = miembros.filter((m) => m.estado === "vencido").length
  const checkInsHoy = checkIns.filter((c) => c.fecha === new Date().toISOString().split("T")[0]).length
  const ingresosMes = pagos
    .filter((p) => p.fecha.startsWith(new Date().toISOString().slice(0, 7)))
    .reduce((sum, p) => sum + p.monto, 0)

  // Filtered data
  const filteredMembers = miembros.filter((miembro) => {
    const searchTermLower = searchTerm.toLowerCase()
    const matchesSearch =
      (miembro.nombre?.toLowerCase() || "").includes(searchTermLower) ||
      (miembro.dni || "").includes(searchTerm) ||
      (miembro.codigo?.toLowerCase() || "").includes(searchTermLower) ||
      (miembro.email?.toLowerCase() || "").includes(searchTermLower)

    const matchesStatus = filterStatus === "todos" || miembro.estado === filterStatus

    return matchesSearch && matchesStatus
  })

  const filteredMembersForPayment = miembros.filter((miembro) => {
    const searchTermLower = paymentSearch.toLowerCase()
    return (
      (miembro.dni || "").includes(paymentSearch) ||
      (miembro.nombre?.toLowerCase() || "").includes(searchTermLower) ||
      (miembro.codigo?.toLowerCase() || "").includes(searchTermLower)
    )
  })

  const membershipAmount = tiposMembresia.find((t) => t.nombre === selectedMember?.tipoMembresia)?.precio || 0

  const asistencias = checkIns.map((checkIn) => ({
    id: checkIn.id,
    fecha: checkIn.fecha,
    hora: checkIn.hora,
    miembro: checkIn.miembroNombre,
    codigo: checkIn.miembroId,
    metodo: checkIn.metodo === "manual" ? "Código Manual" : "Escaneo QR",
  }))

  const [showTooltip, setShowTooltip] = useState(false)

  useEffect(() => {
    if (currentPage === "dashboard" && isAuthenticated) {
      setShowTooltip(true)
      const timer = setTimeout(() => {
        setShowTooltip(false)
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [currentPage, isAuthenticated])

  const RadialNavigationMenu = ({
    activeTab,
    onTabChange,
    onLogout,
  }: {
    activeTab: string
    onTabChange: (tab: string) => void
    onLogout: () => void
  }) => {
    const [isOpen, setIsOpen] = useState(false)

    const menuItems = [
      { id: "dashboard", icon: BarChart3, label: "Dashboard", color: "text-blue-400" },
      { id: "miembros", icon: Users, label: "Miembros", color: "text-green-400" },
      { id: "membresias", icon: CreditCard, label: "Membresías", color: "text-purple-400" },
      { id: "asistencias", icon: Activity, label: "Asistencias", color: "text-yellow-400" },
      { id: "payments", icon: DollarSign, label: "Pagos", color: "text-cyan-400" },
      { id: "logout", icon: LogOut, label: "Salir", color: "text-red-400" },
    ]

    const handleItemClick = (item: any) => {
      if (item.id === "logout") {
        onLogout()
      } else {
        onTabChange(item.id)
      }
      setIsOpen(false)
    }

    const handleToggleMenu = (e: React.MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setIsOpen(!isOpen)
    }

    const handleBackdropClick = (e: React.MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setIsOpen(false)
    }

    const getItemPosition = (index: number, total: number) => {
      const angle = (index * 360) / total - 90 // Start from top
      const radius = 120 // Increased radius for better spacing
      const x = Math.cos((angle * Math.PI) / 180) * radius
      const y = Math.sin((angle * Math.PI) / 180) * radius
      return { x, y }
    }

    return (
      <>
        {isOpen && (
          <div
            className="md:hidden fixed inset-0 bg-black/50 backdrop-blur-lg z-40 transition-all duration-500 ease-out"
            onClick={handleBackdropClick}
          />
        )}

        {isOpen && (
          <div className="md:hidden fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50 transition-all duration-500 ease-out">
            {menuItems.map((item, index) => {
              const { x, y } = getItemPosition(index, menuItems.length)
              const Icon = item.icon
              return (
                <button
                  key={item.id}
                  onClick={() => handleItemClick(item)}
                  className={`absolute w-16 h-16 rounded-full bg-gray-900/95 border-2 border-gray-600 
                  flex items-center justify-center transition-all duration-700 ease-out hover:scale-125
                  ${item.color} hover:border-orange-400 shadow-xl hover:shadow-orange-400/50
                  backdrop-blur-sm animate-in slide-in-from-bottom-8 fade-in zoom-in-50`}
                  style={{
                    left: `${x}px`,
                    top: `${y}px`,
                    transform: "translate(-50%, -50%)",
                    animationDelay: `${index * 100}ms`,
                    animationDuration: "600ms",
                    animationFillMode: "both",
                  }}
                >
                  <Icon className="h-6 w-6" />
                  <span className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 text-xs font-medium text-white whitespace-nowrap bg-gray-900/90 px-2 py-1 rounded-md border border-gray-600">
                    {item.label}
                  </span>
                </button>
              )
            })}
          </div>
        )}

        <div className="md:hidden fixed bottom-8 left-1/2 transform -translate-x-1/2 z-50">
          {/* Tooltip */}
          {showTooltip && !isOpen && (
            <div className="absolute -top-12 left-1/2 transform -translate-x-1/2 bg-orange-500 text-black px-3 py-1 rounded-lg text-sm font-medium animate-bounce">
              PRESIONA AQUÍ...
              <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-orange-500"></div>
            </div>
          )}

          <button
            onClick={handleToggleMenu}
            className={`w-14 h-14 rounded-full bg-gradient-to-r from-orange-500 to-orange-600 
        shadow-lg hover:shadow-orange-500/40 flex items-center justify-center
        transition-all duration-500 ease-out hover:scale-105 active:scale-95 border-2 border-orange-400/50
        ${isOpen ? "rotate-45 bg-red-500" : "rotate-0"}`}
          >
            {isOpen ? <X className="h-6 w-6 text-white" /> : <Plus className="h-6 w-6 text-black" />}
          </button>
        </div>
      </>
    )
  }

  const handleTabChange = (tab: string) => {
    setIsPageTransitioning(true)

    setTimeout(() => {
      setActiveTab(tab)
      // Auto-scroll to top when changing pages
      window.scrollTo({ top: 0, behavior: "smooth" })

      setTimeout(() => {
        setIsPageTransitioning(false)
      }, 150)
    }, 150)
  }

  const handleLogout = () => {
    setIsPageTransitioning(true)

    setTimeout(() => {
      setIsAuthenticated(false)
      setCurrentPage("home")
      setActiveTab("dashboard")
      window.scrollTo({ top: 0, behavior: "smooth" })
      showNotification("info", "Sesión Cerrada", "Has cerrado sesión exitosamente")
      setIsPageTransitioning(false)
    }, 300)
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setNuevoMiembro((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault()
    registrarMiembro(nuevoMiembro)
  }

  const showNotification = (
    type: "success" | "error" | "warning" | "info",
    title: string,
    message: string,
    playSound = false,
  ) => {
    const notification = {
      id: Date.now().toString(),
      type,
      title,
      message,
      timestamp: new Date().toLocaleString("es-PE"),
      sound: playSound,
    }

    setNotifications([notification])

    // Browser notification
    if (notificationPermission === "granted") {
      new Notification(title, {
        body: message,
        icon: "/favicon.ico",
      })
    }

    // Sound notification
    if (playSound) {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()

      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)

      oscillator.frequency.setValueAtTime(800, audioContext.currentTime)
      oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1)
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime + 0.2)

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3)

      oscillator.start(audioContext.currentTime)
      oscillator.stop(audioContext.currentTime + 0.3)
    }

    // Auto remove after 6 seconds
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== notification.id))
    }, 6000)
  }

  const generarCodigoUnico = () => {
    return Math.random().toString(36).substr(2, 8).toUpperCase()
  }

  const registrarMiembro = (nuevoMiembro: Omit<Miembro, "id" | "codigo" | "fechaRegistro" | "estado" | "qrCode">) => {
    if (miembros.some((m) => m.dni === nuevoMiembro.dni)) {
      showNotification("error", "DNI Duplicado", "Ya existe un miembro registrado con este DNI")
      return
    }

    const tipoMembresia = tiposMembresia.find((t) => t.id === nuevoMiembro.membresia)
    if (!tipoMembresia) {
      showNotification("error", "Tipo de Membresía Inválido", "Seleccione un tipo de membresía válido")
      return
    }

    const codigo = generarCodigoUnico()
    const miembro: Miembro = {
      ...nuevoMiembro,
      id: Date.now().toString(),
      codigo,
      qrCode: codigo,
      fechaRegistro: new Date().toISOString().split("T")[0],
      estado: "activo",
      tipoMembresia: tipoMembresia.nombre,
      membresia: tipoMembresia.nombre,
      diasPermitidos: tipoMembresia.diasPermitidos,
      horariosPermitidos: tipoMembresia.horariosPermitidos,
      fechaVencimiento: new Date(new Date().setMonth(new Date().getMonth() + tipoMembresia.duracionMinima))
        .toISOString()
        .split("T")[0],
    }

    const nuevosMiembros = [...miembros, miembro]
    setMiembros(nuevosMiembros)
    localStorage.setItem("gym-miembros", JSON.stringify(nuevosMiembros))

    setGeneratedMemberCode(codigo)

    showNotification(
      "success",
      "Miembro Registrado",
      `${miembro.nombre} ha sido registrado exitosamente. Código: ${codigo}`,
      true,
    )

    // Reset form
    setNuevoMiembro({
      dni: "",
      nombre: "",
      email: "",
      telefono: "",
      fechaNacimiento: "",
      direccion: "",
      membresia: "",
      observaciones: "",
    })
  }

  const registrarAsistencia = async (codigo: string, metodo: "manual" | "qr") => {
    console.log("[v0] ===== INICIO REGISTRO DE ASISTENCIA =====")
    console.log("[v0] Función registrarAsistencia ejecutada")
    console.log("[v0] Código recibido:", codigo)
    console.log("[v0] Método:", metodo)
    console.log("[v0] Total de miembros en sistema:", miembros.length)

    if (!codigo) {
      console.log("[v0] ERROR: Código vacío")
      showNotification("error", "Código Requerido", "Por favor ingrese un código válido")
      return
    }

    const miembro = miembros.find((m) => m.codigo === codigo || m.qrCode === codigo || m.id === codigo)

    if (!miembro) {
      console.log("[v0] ERROR: Miembro no encontrado")
      showNotification(
        "error",
        "Miembro No Encontrado",
        `El código "${codigo}" no corresponde a ningún miembro registrado`,
      )
      return
    }

    console.log("[v0] Miembro encontrado:", miembro.nombre, "Estado:", miembro.estado)

    if (miembro.estado !== "activo") {
      console.log("[v0] ERROR: Miembro no activo")
      showNotification("error", "Membresía Inactiva", `La membresía de ${miembro.nombre} está ${miembro.estado}`)
      return
    }

    // Check daily attendance
    const today = new Date().toISOString().split("T")[0]
    const todayCheckIns = checkIns.filter((checkIn) => checkIn.miembroId === miembro.id && checkIn.fecha === today)

    if (todayCheckIns.length > 0) {
      const lastCheckIn = todayCheckIns[todayCheckIns.length - 1]
      setDuplicateAttendanceError({
        miembro: miembro.nombre,
        codigo: codigo,
        hora: lastCheckIn.hora,
        fecha: today,
      })
      setCurrentPage("attendance-error")
      return
    }

    // Validate membership day
    const dayNames = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"]
    const currentDay = dayNames[new Date().getDay()]

    if (!miembro.diasPermitidos?.includes(currentDay)) {
      showNotification(
        "error",
        "Acceso No Permitido",
        `Su membresía "${miembro.membresia}" no permite acceso los ${currentDay}s`,
      )
      return
    }

    console.log("[v0] ✅ Todas las validaciones pasaron - Registrando asistencia")

    const newCheckIn: CheckIn = {
      id: Date.now().toString(),
      miembroId: miembro.id,
      miembroNombre: miembro.nombre,
      fecha: today,
      hora: new Date().toTimeString().slice(0, 5),
      metodo,
      valido: true,
    }

    const updatedCheckIns = [...checkIns, newCheckIn]
    setCheckIns(updatedCheckIns)
    localStorage.setItem("gym-checkins", JSON.stringify(updatedCheckIns))

    showNotification("success", "✅ Asistencia Registrada", `¡Bienvenido ${miembro.nombre}!`)

    setLastAttendance({
      miembro: miembro.nombre,
      fecha: new Date().toLocaleDateString(),
      hora: new Date().toLocaleTimeString(),
      metodo: metodo === "manual" ? "Código Manual" : "Escaneo QR",
    })

    setCurrentPage("attendance-success")
    setManualCode("")
    setAttendanceMethod(null)
  }

  const startCamera = async () => {
    try {
      setIsScanning(true)
      setCameraActive(true)
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      })

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.play()
      }
    } catch (error) {
      console.error("Error accessing camera:", error)
      alert("No se pudo acceder a la cámara")
      setIsScanning(false)
      setCameraActive(false)
    }
  }

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream
      stream.getTracks().forEach((track) => track.stop())
    }
    setIsScanning(false)
    setCameraActive(false)
  }

  const generatePDF = (payment: any, member: any) => {
    const canvas = document.createElement("canvas")
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // Set canvas size for A4-like proportions
    canvas.width = 600
    canvas.height = 800

    // Background
    ctx.fillStyle = "#000000"
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Header with gradient effect
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, 100)
    gradient.addColorStop(0, "#f97316")
    gradient.addColorStop(1, "#ea580c")
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, canvas.width, 100)

    // GYMPRO Title
    ctx.fillStyle = "#000000"
    ctx.font = "bold 32px Arial"
    ctx.textAlign = "center"
    ctx.fillText("GYMPRO", canvas.width / 2, 45)

    ctx.font = "14px Arial"
    ctx.fillText("Sistema de Gestión de Gimnasio", canvas.width / 2, 70)

    // Receipt Title
    ctx.fillStyle = "#ffffff"
    ctx.font = "bold 24px Arial"
    ctx.fillText("COMPROBANTE DE PAGO", canvas.width / 2, 140)

    // Receipt details
    const currentDate = new Date()
    const receiptNumber = `${payment.id}`

    ctx.font = "12px Arial"
    ctx.fillStyle = "#cccccc"
    ctx.textAlign = "right"
    ctx.fillText(`Comprobante N°: ${receiptNumber}`, canvas.width - 40, 170)
    ctx.fillText(`Fecha: ${currentDate.toLocaleDateString()}`, canvas.width - 40, 190)
    ctx.fillText(`Hora: ${currentDate.toLocaleTimeString()}`, canvas.width - 40, 210)

    // Client section
    ctx.fillStyle = "#f97316"
    ctx.fillRect(40, 240, canvas.width - 80, 30)
    ctx.fillStyle = "#000000"
    ctx.font = "bold 14px Arial"
    ctx.textAlign = "left"
    ctx.fillText("DATOS DEL CLIENTE", 50, 260)

    // Client details
    ctx.fillStyle = "#ffffff"
    ctx.font = "12px Arial"
    let yPos = 290
    ctx.fillText(`Nombre: ${member.nombre}`, 50, yPos)
    yPos += 20
    ctx.fillText(`DNI: ${member.dni}`, 50, yPos)
    yPos += 20
    ctx.fillText(`Código de Miembro: ${member.codigo}`, 50, yPos)
    yPos += 20
    ctx.fillText(`Teléfono: ${member.telefono || "No especificado"}`, 50, yPos)
    yPos += 20
    ctx.fillText(`Email: ${member.email || "No especificado"}`, 50, yPos)

    // Payment section
    yPos += 40
    ctx.fillStyle = "#f97316"
    ctx.fillRect(40, yPos, canvas.width - 80, 30)
    ctx.fillStyle = "#000000"
    ctx.font = "bold 14px Arial"
    ctx.fillText("DETALLES DEL PAGO", 50, yPos + 20)

    // Payment details
    yPos += 50
    ctx.fillStyle = "#ffffff"
    ctx.font = "12px Arial"
    const membershipType = tiposMembresia.find((t) => t.nombre === member.tipoMembresia)
    ctx.fillText(`Tipo de Membresía: ${member.tipoMembresia}`, 50, yPos)
    yPos += 20
    ctx.fillText(
      `Método de Pago: ${payment.metodoPago.charAt(0).toUpperCase() + payment.metodoPago.slice(1)}`,
      50,
      yPos,
    )
    yPos += 20
    ctx.fillText(`Duración: 1 mes`, 50, yPos)
    yPos += 20

    // Calculate expiration date
    const expirationDate = new Date()
    expirationDate.setMonth(expirationDate.getMonth() + 1)
    ctx.fillText(`Fecha de Vencimiento: ${expirationDate.toLocaleDateString()}`, 50, yPos)

    // Total amount section
    yPos += 50
    ctx.fillStyle = "#10b981"
    ctx.fillRect(40, yPos, canvas.width - 80, 50)
    ctx.fillStyle = "#ffffff"
    ctx.font = "bold 20px Arial"
    ctx.textAlign = "center"
    ctx.fillText(`TOTAL PAGADO: S/ ${payment.monto}`, canvas.width / 2, yPos + 32)

    // Footer
    yPos += 80
    ctx.fillStyle = "#666666"
    ctx.font = "10px Arial"
    ctx.textAlign = "center"
    ctx.fillText("Gracias por confiar en GYMPRO", canvas.width / 2, yPos)
    ctx.fillText("Este comprobante es válido como constancia de pago", canvas.width / 2, yPos + 15)
    ctx.fillText("Para consultas: info@gympro.com | Tel: (01) 123-4567", canvas.width / 2, yPos + 30)

    // Convert to blob and download
    canvas.toBlob((blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `GYMPRO-Comprobante-${receiptNumber}.png`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
      }
    })

    return canvas.toDataURL()
  }

  const sendWhatsAppReceipt = (phoneNumber: string, member: any, payment: any) => {
    if (!phoneNumber) {
      showNotification("info", "Información", "No se proporcionó número de teléfono para envío")
      return
    }

    const message = `🏋️ *GYMPRO - Comprobante de Pago* 🏋️

📋 *DATOS DEL CLIENTE*
👤 Nombre: ${member.nombre}
🆔 DNI: ${member.dni}
🔢 Código: ${member.codigo}

💳 *DETALLES DEL PAGO*
📅 Fecha: ${new Date().toLocaleDateString()}
⏰ Hora: ${new Date().toLocaleTimeString()}
🏃 Membresía: ${member.tipoMembresia}
💰 Método: ${payment.metodoPago.charAt(0).toUpperCase() + payment.metodoPago.slice(1)}
💵 *Total: S/ ${payment.monto}*

✅ Pago procesado exitosamente
📱 Comprobante generado automáticamente

¡Gracias por confiar en GYMPRO! 💪`

    const encodedMessage = encodeURIComponent(message)
    const whatsappUrl = `https://wa.me/${phoneNumber.replace(/\D/g, "")}?text=${encodedMessage}`

    window.open(whatsappUrl, "_blank")
    showNotification("success", "WhatsApp", "Redirigiendo a WhatsApp para enviar comprobante")
  }

  const processPayment = async () => {
    if (!paymentMethod) {
      showNotification("error", "Error", "Seleccione un método de pago")
      return
    }

    const membershipType =
      tiposMembresia.find((t) => t.nombre === selectedMember?.tipoMembresia) ||
      tiposMembresia.find((t) => t.id === selectedMember?.tipoMembresia)
    const amount = membershipType?.precio || 0

    if (amount === 0) {
      showNotification("error", "Error", "No se pudo calcular el monto de la membresía")
      return
    }

    const paymentId = `GYMPRO-${Date.now()}`
    const currentDate = new Date()

    const payment = {
      id: paymentId,
      miembroId: selectedMember!.id,
      miembroNombre: selectedMember!.nombre,
      monto: amount,
      metodoPago: paymentMethod.toLowerCase() as "efectivo" | "yape" | "plin" | "tarjeta",
      fecha: currentDate.toISOString().split("T")[0],
      concepto: `Membresía ${selectedMember!.tipoMembresia}`,
      estado: "completado" as const,
    }

    const newPagos = [...pagos, payment]
    setPagos(newPagos)
    localStorage.setItem("gympro_pagos", JSON.stringify(newPagos))

    const updatedMember = {
      ...selectedMember!,
      fechaVencimiento: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    }

    const updatedMiembros = miembros.map((m) => (m.id === selectedMember!.id ? updatedMember : m))
    setMiembros(updatedMiembros)
    localStorage.setItem("gympro_miembros", JSON.stringify(updatedMiembros))

    showNotification("success", "Pago Procesado", `Pago de S/. ${amount} registrado exitosamente`, true)

    setTimeout(() => {
      generatePDF(payment, selectedMember!)

      if (phoneNumber) {
        setTimeout(() => {
          sendWhatsAppReceipt(phoneNumber, selectedMember!, payment)
        }, 1000)
      }
    }, 500)

    // Reset form
    setSelectedMember(null)
    setPaymentMethod("")
    setPhoneNumber("")
    setSearchTerm("")
    setPaymentSearch("")
  }

  useEffect(() => {
    const requestNotificationPermission = async () => {
      if ("Notification" in window) {
        const permission = await Notification.requestPermission()
        setNotificationPermission(permission)
      }
    }

    requestNotificationPermission()

    // Load memberships
    const membresiasPredefinidas: TipoMembresia[] = [
      {
        id: "1",
        nombre: "Diario",
        precio: 120,
        descripcion: "Acceso todos los días de la semana",
        beneficios: ["Acceso completo al gimnasio", "Uso de todas las máquinas", "Duchas y vestuarios"],
        duracionMinima: 1,
        duracionMaxima: 12,
        activo: true,
        color: "#f97316",
        popular: true,
        descuentos: { meses3: 5, meses6: 10, meses12: 15 },
        diasPermitidos: ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"],
        horariosPermitidos: { inicio: "00:00", fin: "23:59" },
      },
      {
        id: "2",
        nombre: "Interdiario",
        precio: 80,
        descripcion: "Acceso lunes, miércoles, viernes y domingo",
        beneficios: ["Acceso al gimnasio 4 días por semana", "Uso de máquinas básicas", "Duchas"],
        duracionMinima: 1,
        duracionMaxima: 12,
        activo: true,
        color: "#3b82f6",
        popular: false,
        descuentos: { meses3: 10, meses6: 15, meses12: 20 },
        diasPermitidos: ["lunes", "miércoles", "viernes", "domingo"],
        horariosPermitidos: { inicio: "00:00", fin: "23:59" },
      },
      {
        id: "3",
        nombre: "Fines de Semana",
        precio: 60,
        descripcion: "Acceso sábados y domingos",
        beneficios: ["Acceso fines de semana", "Uso de todas las máquinas", "Duchas"],
        duracionMinima: 1,
        duracionMaxima: 12,
        activo: true,
        color: "#10b981",
        popular: false,
        descuentos: { meses3: 5, meses6: 10, meses12: 15 },
        diasPermitidos: ["sábado", "domingo"],
        horariosPermitidos: { inicio: "00:00", fin: "23:59" },
      },
      {
        id: "4",
        nombre: "Estudiante",
        precio: 70,
        descripcion: "Acceso de lunes a viernes las 24 horas",
        beneficios: ["Acceso completo", "Descuento estudiantil", "Uso de todas las máquinas"],
        duracionMinima: 1,
        duracionMaxima: 12,
        activo: true,
        color: "#8b5cf6",
        popular: false,
        descuentos: { meses3: 10, meses6: 15, meses12: 20 },
        diasPermitidos: ["lunes", "martes", "miércoles", "jueves", "viernes"],
        horariosPermitidos: { inicio: "00:00", fin: "23:59" },
      },
    ]

    const stored = localStorage.getItem("tiposMembresia")
    if (!stored) {
      setTiposMembresia(membresiasPredefinidas)
      localStorage.setItem("tiposMembresia", JSON.stringify(membresiasPredefinidas))
    } else {
      setTiposMembresia(JSON.parse(stored))
    }

    // Load other data
    const storedMiembros = localStorage.getItem("gym-miembros")
    if (storedMiembros) setMiembros(JSON.parse(storedMiembros))

    const storedCheckIns = localStorage.getItem("gym-checkins")
    if (storedCheckIns) setCheckIns(JSON.parse(storedCheckIns))

    const storedPagos = localStorage.getItem("gympro_pagos")
    if (storedPagos) setPagos(JSON.parse(storedPagos))

    // Simulate loading
    setTimeout(() => {
      setCurrentPage("home")
    }, 3000)
  }, [])

  // Notifications positioned at bottom-right
  const NotificationContainer = () => (
    <div className="fixed bottom-4 right-4 z-50 space-y-2">
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className={`max-w-sm p-4 rounded-lg shadow-lg border transition-all duration-300 ${
            notification.type === "success"
              ? "bg-green-900 border-green-700 text-green-100"
              : notification.type === "error"
                ? "bg-red-900 border-red-700 text-red-100"
                : notification.type === "warning"
                  ? "bg-yellow-900 border-yellow-700 text-yellow-100"
                  : "bg-blue-900 border-blue-700 text-blue-100"
          }`}
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h4 className="font-medium">{notification.title}</h4>
              <p className="text-sm opacity-90 mt-1">{notification.message}</p>
              <p className="text-xs opacity-70 mt-2">{notification.timestamp}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setNotifications((prev) => prev.filter((n) => n.id !== notification.id))}
              className="ml-2 h-6 w-6 p-0 text-current hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  )

  // Loading Page
  if (currentPage === "loading") {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center">
        <div className="text-center space-y-8">
          <div className="text-6xl font-bold text-orange-500 mb-8">GYMPRO</div>
          <div className="w-64 h-2 bg-gray-800 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-orange-500 to-orange-600 rounded-full animate-pulse"></div>
          </div>
          <p className="text-orange-400 text-lg">Cargando sistema...</p>
        </div>
      </div>
    )
  }

  // Home Page
  if (currentPage === "home") {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center p-4">
        <div className="text-center space-y-8 sm:space-y-12">
          <div className="text-4xl sm:text-6xl font-bold text-orange-500 mb-8 sm:mb-12">GYMPRO</div>
          <div className="space-y-4 sm:space-y-6">
            <Button
              onClick={() => setCurrentPage("attendance")}
              className="w-full sm:w-64 h-14 sm:h-16 text-lg sm:text-xl bg-orange-500 hover:bg-orange-600 text-black font-bold"
            >
              <Users className="mr-2 sm:mr-3 h-5 w-5 sm:h-6 sm:w-6" />
              ASISTENCIA
            </Button>
            <Button
              onClick={() => setCurrentPage("admin-login")}
              className="w-full sm:w-64 h-14 sm:h-16 text-lg sm:text-xl bg-gray-800 hover:bg-gray-700 text-orange-500 border border-orange-500 font-bold"
            >
              <Settings className="mr-2 sm:mr-3 h-5 w-5 sm:h-6 sm:w-6" />
              ADMINISTRADOR
            </Button>
          </div>
        </div>
        <NotificationContainer />
      </div>
    )
  }

  // Attendance Page
  if (currentPage === "attendance") {
    return (
      <div className="min-h-screen bg-black p-4">
        <div className="max-w-md mx-auto">
          <div className="flex items-center mb-6 sm:mb-8">
            <Button
              variant="ghost"
              onClick={() => setCurrentPage("home")}
              className="text-orange-500 hover:bg-gray-800"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-lg sm:text-2xl font-bold text-orange-500 ml-4">Registro de Asistencia</h1>
          </div>

          <div className="space-y-4 sm:space-y-6">
            <Button
              onClick={() => setAttendanceMethod("manual")}
              className="w-full h-14 sm:h-16 text-base sm:text-lg bg-orange-500 hover:bg-orange-600 text-black"
            >
              <Edit className="mr-2 sm:mr-3 h-5 w-5 sm:h-6 sm:w-6" />
              Código Manual
            </Button>
            <Button
              onClick={() => {
                setAttendanceMethod("qr")
                startCamera()
              }}
              className="w-full h-14 sm:h-16 text-base sm:text-lg bg-gray-800 hover:bg-gray-700 text-orange-500 border border-orange-500"
            >
              <QrCode className="mr-2 sm:mr-3 h-5 w-5 sm:h-6 sm:w-6" />
              Escanear QR
            </Button>
          </div>

          {attendanceMethod === "manual" && (
            <Card className="mt-8 bg-gray-900 border-gray-800">
              <CardHeader>
                <CardTitle className="text-orange-500">Ingrese su código</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input
                  placeholder="Código de miembro"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                  className="bg-gray-800 border-gray-700 text-white text-center text-lg"
                />
                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setAttendanceMethod(null)
                      setManualCode("")
                    }}
                    className="flex-1"
                  >
                    Cancelar
                  </Button>
                  <Button
                    onClick={() => registrarAsistencia(manualCode, "manual")}
                    disabled={!manualCode}
                    className="flex-1 bg-orange-500 hover:bg-orange-600 text-black"
                  >
                    Registrar
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {attendanceMethod === "qr" && (
            <Card className="mt-8 bg-gray-900 border-gray-800">
              <CardHeader>
                <CardTitle className="text-orange-500">Escanear Código QR</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative bg-gray-800 rounded-lg p-4 min-h-[200px] flex items-center justify-center">
                  {cameraActive ? (
                    <div className="text-center">
                      <QrCode className="h-16 w-16 text-orange-500 mx-auto mb-4" />
                      <p className="text-gray-400 mb-4">Apunte la cámara al código QR</p>
                      <p className="text-sm text-gray-500">Presione ENTER para simular escaneo</p>
                    </div>
                  ) : (
                    <div className="text-center">
                      <Camera className="h-16 w-16 text-gray-600 mx-auto mb-4" />
                      <p className="text-gray-500">Cámara desactivada</p>
                    </div>
                  )}
                </div>
                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setAttendanceMethod(null)
                      setCameraActive(false)
                    }}
                    className="flex-1"
                  >
                    Cancelar
                  </Button>
                  <Button
                    onClick={() => {
                      const simulatedCode = prompt("Ingrese código QR:")
                      if (simulatedCode) {
                        registrarAsistencia(simulatedCode.toUpperCase(), "qr")
                      }
                    }}
                    className="flex-1 bg-orange-500 hover:bg-orange-600 text-black"
                  >
                    Simular Escaneo
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
        <NotificationContainer />
      </div>
    )
  }

  // Attendance Success Page
  if (currentPage === "attendance-success") {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <Card className="w-full max-w-md bg-gray-900 border-gray-800">
          <CardContent className="p-6 text-center">
            <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check className="h-8 w-8 text-white" />
            </div>
            <h2 className="text-xl font-bold text-green-500 mb-2">¡Asistencia Registrada!</h2>
            <p className="text-gray-400 mb-6">Su ingreso ha sido registrado exitosamente</p>

            {lastAttendance && (
              <div className="bg-gray-800 rounded-lg p-4 mb-6 text-left">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <span className="text-gray-400">Miembro:</span>
                  <span className="text-orange-500">{lastAttendance.miembro}</span>
                  <span className="text-gray-400">Fecha:</span>
                  <span className="text-white">{lastAttendance.fecha}</span>
                  <span className="text-gray-400">Hora:</span>
                  <span className="text-white">{lastAttendance.hora}</span>
                  <span className="text-gray-400">Método:</span>
                  <span className="text-orange-500">{lastAttendance.metodo}</span>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <Button
                onClick={() => {
                  setCurrentPage("attendance")
                  setAttendanceMethod(null)
                  setManualCode("")
                }}
                className="w-full bg-orange-500 hover:bg-orange-600 text-black"
              >
                Registrar Otra Asistencia
              </Button>
              <Button variant="outline" onClick={() => setCurrentPage("home")} className="w-full">
                Volver al Inicio
              </Button>
            </div>
          </CardContent>
        </Card>
        <NotificationContainer />
      </div>
    )
  }

  // Attendance Error Page
  if (currentPage === "attendance-error") {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <Card className="w-full max-w-md bg-gray-900 border-gray-800">
          <CardContent className="p-6 text-center">
            <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <X className="h-8 w-8 text-white" />
            </div>
            <h2 className="text-xl font-bold text-red-500 mb-2">Asistencia Ya Registrada</h2>
            <p className="text-gray-400 mb-6">Este miembro ya registró su asistencia hoy</p>

            {duplicateAttendanceError && (
              <div className="bg-gray-800 rounded-lg p-4 mb-6 text-left">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <span className="text-gray-400">Miembro:</span>
                  <span className="text-orange-500">{duplicateAttendanceError.miembro}</span>
                  <span className="text-gray-400">Primera asistencia:</span>
                  <span className="text-white">{duplicateAttendanceError.hora}</span>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <Button
                onClick={() => {
                  setCurrentPage("attendance")
                  setAttendanceMethod(null)
                  setManualCode("")
                }}
                className="w-full bg-orange-500 hover:bg-orange-600 text-black"
              >
                Registrar Otro Miembro
              </Button>
              <Button variant="outline" onClick={() => setCurrentPage("home")} className="w-full">
                Volver al Inicio
              </Button>
            </div>
          </CardContent>
        </Card>
        <NotificationContainer />
      </div>
    )
  }

  // Admin Login Page
  if (currentPage === "admin-login") {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <Card className="w-full max-w-md bg-gray-900 border-gray-800">
          <CardHeader>
            <div className="flex items-center mb-4">
              <Button
                variant="ghost"
                onClick={() => setCurrentPage("home")}
                className="text-orange-500 hover:bg-gray-800 mr-2"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <CardTitle className="text-xl font-bold text-orange-500">Acceso Administrador</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-400 mb-2 block">Usuario</label>
              <Input
                type="text"
                placeholder="Ingrese usuario"
                value={loginData.username}
                onChange={(e) => setLoginData({ ...loginData, username: e.target.value })}
                className="bg-gray-800 border-gray-700 text-white"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-400 mb-2 block">Contraseña</label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Ingrese contraseña"
                  value={loginData.password}
                  onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                  className="bg-gray-800 border-gray-700 text-white pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 text-gray-400 hover:text-white"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            <Button
              onClick={() => {
                if (loginData.username === "admin" && loginData.password === "gympro2024") {
                  setIsAuthenticated(true)
                  setCurrentPage("dashboard")
                  showNotification("success", "Acceso Concedido", "Bienvenido al sistema GYMPRO")
                } else {
                  showNotification("error", "Acceso Denegado", "Usuario o contraseña incorrectos")
                }
              }}
              className="w-full bg-orange-500 hover:bg-orange-600 text-black font-medium"
            >
              <LogIn className="mr-2 h-4 w-4" />
              Iniciar Sesión
            </Button>
          </CardContent>
        </Card>
        <NotificationContainer />
      </div>
    )
  }

  // Dashboard - Main Admin Interface
  if (currentPage === "dashboard" && isAuthenticated) {
    return (
      <div className="min-h-screen bg-black text-white">
        <div
          className={`transition-all duration-300 ${isPageTransitioning ? "opacity-0 scale-95" : "opacity-100 scale-100"}`}
        >
          {/* Mobile Header */}
          <div className="md:hidden bg-gray-900 border-b border-gray-800 px-4 py-3">
            <div className="text-xl font-bold text-orange-500 text-center">GYMPRO</div>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex bg-gray-900 border-b border-gray-800 px-6 py-4 items-center justify-between">
            <div className="text-2xl font-bold text-orange-500">Dashboard GYMPRO</div>
            <Button
              onClick={handleLogout}
              variant="outline"
              className="border-orange-500 text-orange-500 hover:bg-orange-500 hover:text-black bg-transparent"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Cerrar Sesión
            </Button>
          </div>

          {/* Desktop Content */}
          <div className="hidden md:block p-6">
            <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
              <TabsList className="grid w-full grid-cols-5 bg-gray-900 border border-gray-800">
                <TabsTrigger
                  value="dashboard"
                  className="data-[state=active]:bg-orange-500 data-[state=active]:text-black"
                >
                  <BarChart3 className="mr-2 h-4 w-4" />
                  Dashboard
                </TabsTrigger>
                <TabsTrigger
                  value="miembros"
                  className="data-[state=active]:bg-orange-500 data-[state=active]:text-black"
                >
                  <Users className="mr-2 h-4 w-4" />
                  Miembros
                </TabsTrigger>
                <TabsTrigger
                  value="membresias"
                  className="data-[state=active]:bg-orange-500 data-[state=active]:text-black"
                >
                  <CreditCard className="mr-2 h-4 w-4" />
                  Membresías
                </TabsTrigger>
                <TabsTrigger
                  value="asistencias"
                  className="data-[state=active]:bg-orange-500 data-[state=active]:text-black"
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  Asistencias
                </TabsTrigger>
                <TabsTrigger
                  value="payments"
                  className="data-[state=active]:bg-orange-500 data-[state=active]:text-black"
                >
                  <DollarSign className="mr-2 h-4 w-4" />
                  Pagos
                </TabsTrigger>
              </TabsList>

              {/* Dashboard Content */}
              <TabsContent value="dashboard" className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                  <Card className="bg-gray-900 border-gray-800">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-400">Miembros Activos</p>
                          <p className="text-2xl font-bold text-white">{miembrosActivos}</p>
                        </div>
                        <Users className="h-8 w-8 text-orange-500" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-gray-900 border-gray-800">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-400">Asistencias Hoy</p>
                          <p className="text-2xl font-bold text-white">{checkInsHoy}</p>
                        </div>
                        <Activity className="h-8 w-8 text-green-500" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-gray-900 border-gray-800">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-400">Ingresos del Mes</p>
                          <p className="text-2xl font-bold text-white">S/ {ingresosMes}</p>
                        </div>
                        <DollarSign className="h-8 w-8 text-blue-500" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-gray-900 border-gray-800">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-400">Membresías Vencidas</p>
                          <p className="text-2xl font-bold text-white">{miembrosVencidos}</p>
                        </div>
                        <AlertTriangle className="h-8 w-8 text-red-500" />
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Members Tab */}
              <TabsContent value="miembros" className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-orange-500">Gestión de Miembros</h2>
                  <Button
                    onClick={() => setCurrentPage("add-member")}
                    className="bg-orange-500 hover:bg-orange-600 text-black"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Agregar Miembro
                  </Button>
                </div>

                {/* Search and Filter */}
                <Card className="mb-6 bg-gray-900 border-gray-800">
                  <CardContent className="p-4">
                    <div className="flex flex-col sm:flex-row gap-4">
                      <div className="flex-1">
                        <Input
                          placeholder="Buscar por nombre, DNI, código o email..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="bg-gray-800 border-gray-700 text-white"
                        />
                      </div>
                      <Select value={filterStatus} onValueChange={setFilterStatus}>
                        <SelectTrigger className="w-full sm:w-48 bg-gray-800 border-gray-700 text-white">
                          <SelectValue placeholder="Filtrar por estado" />
                        </SelectTrigger>
                        <SelectContent className="bg-gray-800 border-gray-700">
                          <SelectItem value="todos">Todos</SelectItem>
                          <SelectItem value="activo">Activos</SelectItem>
                          <SelectItem value="vencido">Vencidos</SelectItem>
                          <SelectItem value="suspendido">Suspendidos</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>

                {/* Members Table */}
                <Card className="bg-gray-900 border-gray-800">
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-left p-4 text-orange-500 font-medium">Miembro</TableHead>
                            <TableHead className="text-left p-4 text-orange-500 font-medium">DNI</TableHead>
                            <TableHead className="text-left p-4 text-orange-500 font-medium">Código</TableHead>
                            <TableHead className="text-left p-4 text-orange-500 font-medium">Membresía</TableHead>
                            <TableHead className="text-left p-4 text-orange-500 font-medium">Estado</TableHead>
                            <TableHead className="text-left p-4 text-orange-500 font-medium">Vencimiento</TableHead>
                            <TableHead className="text-left p-4 text-orange-500 font-medium">Acciones</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredMembers.map((miembro, index) => (
                            <TableRow key={index} className="border-b border-gray-800 hover:bg-gray-800">
                              <TableCell className="p-4">
                                <div>
                                  <div className="font-medium text-white">{miembro.nombre}</div>
                                  <div className="text-sm text-gray-400">{miembro.email}</div>
                                </div>
                              </TableCell>
                              <TableCell className="p-4 text-white">{miembro.dni}</TableCell>
                              <TableCell className="p-4 text-orange-500 font-mono">{miembro.codigo}</TableCell>
                              <TableCell className="p-4 text-white">{miembro.tipoMembresia}</TableCell>
                              <TableCell className="p-4">
                                <span
                                  className={`px-2 py-1 rounded-full text-xs font-medium ${
                                    miembro.estado === "activo"
                                      ? "bg-green-900 text-green-300"
                                      : miembro.estado === "vencido"
                                        ? "bg-red-900 text-red-300"
                                        : "bg-yellow-900 text-yellow-300"
                                  }`}
                                >
                                  {miembro.estado}
                                </span>
                              </TableCell>
                              <TableCell className="p-4 text-white">{miembro.fechaVencimiento}</TableCell>
                              <TableCell className="p-4">
                                <div className="flex space-x-2">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="text-orange-500 border-orange-500 hover:bg-orange-500 hover:text-black bg-transparent"
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      const confirmDelete = window.confirm(
                                        "¿Estás seguro de que quieres eliminar este miembro?",
                                      )
                                      if (confirmDelete) {
                                        const updatedMiembros = miembros.filter((m) => m.id !== miembro.id)
                                        setMiembros(updatedMiembros)
                                        localStorage.setItem("gym-miembros", JSON.stringify(updatedMiembros))
                                        showNotification(
                                          "success",
                                          "Miembro Eliminado",
                                          "El miembro ha sido eliminado exitosamente.",
                                        )
                                      }
                                    }}
                                    className="text-red-500 border-red-500 hover:bg-red-500 hover:text-white"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Memberships Tab */}
              <TabsContent value="membresias" className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <h2 className="text-2xl font-bold text-orange-500">Gestión de Membresías</h2>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => setCurrentPage("add-membership")}
                      className="bg-orange-500 hover:bg-orange-600 text-black"
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Añadir Membresía
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {tiposMembresia.map((membresia) => (
                    <Card
                      key={membresia.id}
                      className="bg-gray-900 border-gray-800 hover:border-orange-500 transition-colors"
                    >
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle className="text-orange-500">{membresia.nombre}</CardTitle>
                            <p className="text-gray-400 text-sm mt-1">{membresia.descripcion}</p>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingMembership(membresia)
                                setCurrentPage("edit-membership")
                              }}
                              className="border-orange-500 text-orange-500 hover:bg-orange-500 hover:text-black"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          <div className="text-2xl font-bold text-white">
                            S/. {membresia.precio}
                            <span className="text-sm text-gray-400 font-normal">/mes</span>
                          </div>

                          <div className="space-y-2">
                            <div className="text-sm">
                              <span className="text-gray-400">Días permitidos:</span>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {membresia.diasPermitidos.map((dia) => (
                                  <span
                                    key={dia}
                                    className="px-2 py-1 bg-orange-500/20 text-orange-500 rounded text-xs"
                                  >
                                    {dia}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div className="text-sm">
                              <span className="text-gray-400">Horario:</span>
                              <span className="text-white ml-2">
                                {membresia.horariosPermitidos.inicio} - {membresia.horariosPermitidos.fin}
                              </span>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <span className="text-sm text-gray-400">Beneficios:</span>
                            <ul className="text-sm text-gray-300 space-y-1">
                              {membresia.beneficios.map((beneficio, index) => (
                                <li key={index} className="flex items-center">
                                  <div className="w-1 h-1 bg-orange-500 rounded-full mr-2"></div>
                                  {beneficio}
                                </li>
                              ))}
                            </ul>
                          </div>

                          {membresia.popular && (
                            <div className="inline-flex items-center px-2 py-1 bg-orange-500 text-black text-xs font-medium rounded">
                              ⭐ Más Popular
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              {/* Attendance Tab */}
              <TabsContent value="asistencias" className="p-6">
                <h2 className="text-2xl font-bold text-orange-500 mb-6">Registro de Asistencias</h2>
                <Card className="bg-gray-900 border-gray-800">
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-left p-4 text-orange-500 font-medium">Miembro</TableHead>
                            <TableHead className="text-left p-4 text-orange-500 font-medium">Fecha</TableHead>
                            <TableHead className="text-left p-4 text-orange-500 font-medium">Hora</TableHead>
                            <TableHead className="text-left p-4 text-orange-500 font-medium">Método</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {asistencias
                            .slice()
                            .reverse()
                            .map((asistencia, index) => (
                              <TableRow key={index} className="border-b border-gray-800 hover:bg-gray-800">
                                <TableCell className="p-4 text-white">{asistencia.miembro}</TableCell>
                                <TableCell className="p-4 text-white">{asistencia.fecha}</TableCell>
                                <TableCell className="p-4 text-white">{asistencia.hora}</TableCell>
                                <TableCell className="p-4">
                                  <span className="px-2 py-1 bg-orange-500 text-black text-xs rounded">
                                    {asistencia.metodo}
                                  </span>
                                </TableCell>
                              </TableRow>
                            ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Payments Tab */}
              <TabsContent value="payments" className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-orange-500">Gestión de Pagos</h2>
                  <Button
                    onClick={() => setCurrentPage("payments")}
                    className="bg-orange-500 hover:bg-orange-600 text-black"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Procesar Pago
                  </Button>
                </div>

                <Card className="bg-gray-900 border-gray-800">
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-left p-4 text-orange-500 font-medium">Miembro</TableHead>
                            <TableHead className="text-left p-4 text-orange-500 font-medium">Fecha</TableHead>
                            <TableHead className="text-left p-4 text-orange-500 font-medium">Monto</TableHead>
                            <TableHead className="text-left p-4 text-orange-500 font-medium">Método</TableHead>
                            <TableHead className="text-left p-4 text-orange-500 font-medium">Concepto</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pagos
                            .slice()
                            .reverse()
                            .map((pago, index) => (
                              <TableRow key={index} className="border-b border-gray-800 hover:bg-gray-800">
                                <TableCell className="p-4 text-white">{pago.miembroNombre}</TableCell>
                                <TableCell className="p-4 text-white">{pago.fecha}</TableCell>
                                <TableCell className="p-4 text-green-500 font-bold">S/ {pago.monto}</TableCell>
                                <TableCell className="p-4 text-white">{pago.metodoPago}</TableCell>
                                <TableCell className="p-4 text-white">{pago.concepto}</TableCell>
                              </TableRow>
                            ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* Mobile Content */}
          <div className="md:hidden pb-20">
            <div className="p-4">
              {activeTab === "dashboard" && (
                <div className="space-y-6">
                  <h1 className="text-2xl font-bold text-orange-500">Dashboard</h1>
                  <div className="grid grid-cols-2 gap-4">
                    <Card className="bg-gray-900 border-gray-800">
                      <CardContent className="p-4 text-center">
                        <div className="text-2xl font-bold text-orange-500">{miembrosActivos}</div>
                        <div className="text-sm text-gray-400">Miembros Activos</div>
                      </CardContent>
                    </Card>
                    <Card className="bg-gray-900 border-gray-800">
                      <CardContent className="p-4 text-center">
                        <div className="text-2xl font-bold text-green-500">{checkInsHoy}</div>
                        <div className="text-sm text-gray-400">Asistencias Hoy</div>
                      </CardContent>
                    </Card>
                    <Card className="bg-gray-900 border-gray-800">
                      <CardContent className="p-4 text-center">
                        <div className="text-2xl font-bold text-blue-500">S/. {ingresosMes}</div>
                        <div className="text-sm text-gray-400">Ingresos del Mes</div>
                      </CardContent>
                    </Card>
                    <Card className="bg-gray-900 border-gray-800">
                      <CardContent className="p-4 text-center">
                        <div className="text-2xl font-bold text-red-500">{miembrosVencidos}</div>
                        <div className="text-sm text-gray-400">Membresías Vencidas</div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              )}

              {activeTab === "miembros" && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h1 className="text-xl font-bold text-orange-500">Miembros</h1>
                    <Button
                      onClick={() => setCurrentPage("add-member")}
                      size="sm"
                      className="bg-orange-500 hover:bg-orange-600 text-black"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {miembros.slice(0, 5).map((miembro) => (
                      <Card key={miembro.id} className="bg-gray-900 border-gray-800">
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="font-medium text-white">{miembro.nombre}</div>
                              <div className="text-sm text-gray-400">DNI: {miembro.dni}</div>
                              <div className="text-sm text-orange-500">{miembro.tipoMembresia}</div>
                            </div>
                            <div className="text-right">
                              <div className="text-sm text-gray-400">Código</div>
                              <div className="text-sm font-mono text-orange-500">{miembro.codigo}</div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "membresias" && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h1 className="text-xl font-bold text-orange-500">Membresías</h1>
                    <Button
                      onClick={() => setCurrentPage("add-membership")}
                      size="sm"
                      className="bg-orange-500 hover:bg-orange-600 text-black"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {tiposMembresia.map((membresia) => (
                      <Card key={membresia.id} className="bg-gray-900 border-gray-800">
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="font-medium text-orange-500">{membresia.nombre}</div>
                              <div className="text-sm text-gray-400">{membresia.descripcion}</div>
                              <div className="text-lg font-bold text-white mt-1">S/. {membresia.precio}/mes</div>
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingMembership(membresia)
                                setCurrentPage("edit-membership")
                              }}
                              className="border-orange-500 text-orange-500"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "asistencias" && (
                <div className="space-y-4">
                  <h1 className="text-xl font-bold text-orange-500">Asistencias</h1>
                  <div className="space-y-3">
                    {asistencias
                      .slice(0, 10)
                      .reverse()
                      .map((asistencia) => (
                        <Card key={asistencia.id} className="bg-gray-900 border-gray-800">
                          <CardContent className="p-4">
                            <div className="flex justify-between items-center">
                              <div>
                                <div className="font-medium text-white">{asistencia.miembro}</div>
                                <div className="text-sm text-gray-400">
                                  {asistencia.fecha} - {asistencia.hora}
                                </div>
                              </div>
                              <div className="text-sm text-orange-500">{asistencia.metodo}</div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                  </div>
                </div>
              )}

              {activeTab === "payments" && (
                <div className="space-y-4">
                  <h1 className="text-xl font-bold text-orange-500">Pagos</h1>
                  <Button
                    onClick={() => setCurrentPage("payments")}
                    className="w-full bg-orange-500 hover:bg-orange-600 text-black"
                  >
                    Procesar Nuevo Pago
                  </Button>
                  <div className="space-y-3">
                    {pagos
                      .slice(0, 5)
                      .reverse()
                      .map((pago) => (
                        <Card key={pago.id} className="bg-gray-900 border-gray-800">
                          <CardContent className="p-4">
                            <div className="flex justify-between items-start">
                              <div>
                                <div className="font-medium text-white">{pago.miembroNombre}</div>
                                <div className="text-sm text-gray-400">{pago.fecha}</div>
                                <div className="text-sm text-orange-500">{pago.metodoPago}</div>
                              </div>
                              <div className="text-right">
                                <div className="text-lg font-bold text-green-500">S/. {pago.monto}</div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <RadialNavigationMenu activeTab={activeTab} onTabChange={handleTabChange} onLogout={handleLogout} />
        <NotificationContainer />
      </div>
    )
  }

  // Add Member Page
  if (currentPage === "add-member") {
    return (
      <div className="min-h-screen bg-black p-4">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center mb-6">
            <Button
              variant="ghost"
              onClick={() => setCurrentPage("dashboard")}
              className="text-orange-500 hover:bg-gray-800"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold text-orange-500 ml-4">Agregar Nuevo Miembro</h1>
          </div>

          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-6">
              <form onSubmit={handleAddMember} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-400 mb-2 block">DNI *</label>
                    <Input
                      name="dni"
                      value={nuevoMiembro.dni}
                      onChange={handleInputChange}
                      placeholder="12345678"
                      className="bg-gray-800 border-gray-700 text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-400 mb-2 block">Nombre Completo *</label>
                    <Input
                      name="nombre"
                      value={nuevoMiembro.nombre}
                      onChange={handleInputChange}
                      placeholder="Juan Pérez García"
                      className="bg-gray-800 border-gray-700 text-white"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-400 mb-2 block">Teléfono</label>
                    <Input
                      name="telefono"
                      value={nuevoMiembro.telefono}
                      onChange={handleInputChange}
                      placeholder="987654321"
                      className="bg-gray-800 border-gray-700 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-400 mb-2 block">Fecha de Nacimiento</label>
                    <Input
                      name="fechaNacimiento"
                      type="date"
                      value={nuevoMiembro.fechaNacimiento}
                      onChange={handleInputChange}
                      className="bg-gray-800 border-gray-700 text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-400 mb-2 block">Dirección</label>
                  <Input
                    name="direccion"
                    value={nuevoMiembro.direccion}
                    onChange={handleInputChange}
                    placeholder="Av. Principal 123, Lima"
                    className="bg-gray-800 border-gray-700 text-white"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-400 mb-2 block">Tipo de Membresía *</label>
                  <Select
                    value={nuevoMiembro.membresia}
                    onValueChange={(value) => setNuevoMiembro({ ...nuevoMiembro, membresia: value })}
                  >
                    <SelectTrigger className="bg-gray-800 border-gray-700 text-white">
                      <SelectValue placeholder="Seleccionar membresía" />
                    </SelectTrigger>
                    <SelectContent className="bg-gray-800 border-gray-700">
                      {tiposMembresia.map((tipo) => (
                        <SelectItem key={tipo.id} value={tipo.id.toString()} className="text-white hover:bg-gray-700">
                          {tipo.nombre} - S/ {tipo.precio}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-400 mb-2 block">Observaciones</label>
                  <textarea
                    name="observaciones"
                    value={nuevoMiembro.observaciones}
                    onChange={handleInputChange}
                    placeholder="Notas adicionales..."
                    className="w-full p-3 bg-gray-800 border border-gray-700 rounded-md text-white resize-none"
                    rows={3}
                  />
                </div>

                <div className="flex space-x-4 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCurrentPage("dashboard")}
                    className="flex-1"
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" className="flex-1 bg-orange-500 hover:bg-orange-600 text-black">
                    <UserPlus className="mr-2 h-4 w-4" />
                    Agregar Miembro
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
        <NotificationContainer />
      </div>
    )
  }

  // Add Membership Page
  if (currentPage === "add-membership") {
    return (
      <div className="min-h-screen bg-black text-white p-4">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold text-orange-500">Añadir Nueva Membresía</h1>
            <Button
              onClick={() => setCurrentPage("dashboard")}
              variant="outline"
              className="border-gray-600 text-gray-400"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Volver
            </Button>
          </div>

          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  const formData = new FormData(e.target as HTMLFormElement)
                  const newMembership: TipoMembresia = {
                    id: Date.now().toString(),
                    nombre: formData.get("nombre") as string,
                    precio: Number(formData.get("precio")),
                    descripcion: formData.get("descripcion") as string,
                    beneficios: (formData.get("beneficios") as string).split("\n").filter((b) => b.trim()),
                    duracionMinima: Number(formData.get("duracionMinima")),
                    duracionMaxima: Number(formData.get("duracionMaxima")),
                    activo: true,
                    color: "#f97316",
                    popular: false,
                    descuentos: { meses3: 5, meses6: 10, meses12: 15 },
                    diasPermitidos: Array.from(formData.getAll("diasPermitidos")) as string[],
                    horariosPermitidos: {
                      inicio: formData.get("horaInicio") as string,
                      fin: formData.get("horaFin") as string,
                    },
                  }

                  setTiposMembresia([...tiposMembresia, newMembership])
                  localStorage.setItem("tiposMembresia", JSON.stringify([...tiposMembresia, newMembership]))
                  showNotification("success", "Membresía Creada", "La nueva membresía ha sido añadida exitosamente")
                  setCurrentPage("dashboard")
                  setActiveTab("membresias")
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Nombre de la Membresía</label>
                  <input
                    name="nombre"
                    type="text"
                    required
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                    placeholder="Ej: Premium, Básico, etc."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Precio Mensual (S/.)</label>
                  <input
                    name="precio"
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                    placeholder="120.00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Descripción</label>
                  <textarea
                    name="descripcion"
                    required
                    rows={3}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                    placeholder="Descripción de la membresía..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Días Permitidos</label>
                  <div className="grid grid-cols-2 gap-2">
                    {["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"].map((dia) => (
                      <label key={dia} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          name="diasPermitidos"
                          value={dia}
                          className="rounded border-gray-700 text-orange-500 focus:ring-orange-500"
                        />
                        <span className="text-sm text-gray-300 capitalize">{dia}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Hora Inicio</label>
                    <input
                      name="horaInicio"
                      type="time"
                      defaultValue="00:00"
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Hora Fin</label>
                    <input
                      name="horaFin"
                      type="time"
                      defaultValue="23:59"
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Duración Mínima (meses)</label>
                    <input
                      name="duracionMinima"
                      type="number"
                      required
                      min="1"
                      defaultValue="1"
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Duración Máxima (meses)</label>
                    <input
                      name="duracionMaxima"
                      type="number"
                      required
                      min="1"
                      defaultValue="12"
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Beneficios (uno por línea)</label>
                  <textarea
                    name="beneficios"
                    rows={4}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                    placeholder="Acceso completo al gimnasio&#10;Uso de todas las máquinas&#10;Duchas y vestuarios"
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <Button type="submit" className="flex-1 bg-orange-500 hover:bg-orange-600 text-black">
                    Crear Membresía
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCurrentPage("dashboard")}
                    className="flex-1 border-gray-600 text-gray-400"
                  >
                    Cancelar
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
        <NotificationContainer />
      </div>
    )
  }

  // Payments Page
  if (currentPage === "payments") {
    return (
      <div className="min-h-screen bg-black p-4">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <Button
                variant="ghost"
                onClick={() => setCurrentPage("dashboard")}
                className="text-orange-500 hover:bg-gray-800"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <h1 className="text-2xl font-bold text-orange-500 ml-4">Gestión de Pagos</h1>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Search Member */}
            <Card className="bg-gray-900 border-gray-800">
              <CardHeader>
                <CardTitle className="text-orange-500">Buscar Miembro</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-400 mb-2 block">
                    Buscar por DNI, Nombre o Código
                  </label>
                  <Input
                    placeholder="Ingrese DNI, nombre o código..."
                    value={paymentSearch}
                    onChange={(e) => setPaymentSearch(e.target.value)}
                    className="bg-gray-800 border-gray-700 text-white"
                  />
                </div>

                {/* Search Results */}
                {paymentSearch && (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {filteredMembersForPayment.map((miembro) => (
                      <div
                        key={miembro.id}
                        onClick={() => setSelectedMember(miembro)}
                        className="p-3 bg-gray-800 rounded-lg cursor-pointer hover:bg-gray-700 transition-colors"
                      >
                        <div className="font-medium text-white">{miembro.nombre}</div>
                        <div className="text-sm text-gray-400">
                          DNI: {miembro.dni} | Código: {miembro.codigo}
                        </div>
                        <div className="text-sm text-orange-500">Membresía: {miembro.tipoMembresia}</div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Process Payment */}
            <Card className="bg-gray-900 border-gray-800">
              <CardHeader>
                <CardTitle className="text-orange-500">Procesar Pago</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {selectedMember ? (
                  <>
                    <div className="bg-gray-800 rounded-lg p-4">
                      <h3 className="font-medium text-white mb-2">Datos del Miembro</h3>
                      <div className="space-y-1 text-sm">
                        <div>
                          <span className="text-gray-400">Nombre:</span>{" "}
                          <span className="text-white">{selectedMember.nombre}</span>
                        </div>
                        <div>
                          <span className="text-gray-400">DNI:</span>{" "}
                          <span className="text-white">{selectedMember.dni}</span>
                        </div>
                        <div>
                          <span className="text-gray-400">Código:</span>{" "}
                          <span className="text-white">{selectedMember.codigo}</span>
                        </div>
                        <div>
                          <span className="text-gray-400">Membresía:</span>{" "}
                          <span className="text-white">{selectedMember.tipoMembresia}</span>
                        </div>
                        <div>
                          <span className="text-gray-400">Monto:</span>{" "}
                          <span className="text-orange-500 font-bold">S/ {membershipAmount}</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="text-sm font-medium text-gray-400 mb-2 block">Método de Pago</label>
                      <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                        <SelectTrigger className="bg-gray-800 border-gray-700 text-white">
                          <SelectValue placeholder="Seleccionar método" />
                        </SelectTrigger>
                        <SelectContent className="bg-gray-800 border-gray-700">
                          <SelectItem value="efectivo" className="text-white hover:bg-gray-700">
                            Efectivo
                          </SelectItem>
                          <SelectItem value="yape" className="text-white hover:bg-gray-700">
                            Yape
                          </SelectItem>
                          <SelectItem value="plin" className="text-white hover:bg-gray-700">
                            Plin
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-sm font-medium text-gray-400 mb-2 block">
                        Número de Celular (opcional)
                      </label>
                      <Input
                        placeholder="Para envío de comprobante"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        className="bg-gray-800 border-gray-700 text-white"
                      />
                    </div>

                    <Button
                      onClick={processPayment}
                      disabled={!paymentMethod}
                      className="w-full bg-orange-500 hover:bg-orange-600 text-black font-medium"
                    >
                      <CreditCard className="mr-2 h-4 w-4" />
                      Procesar Pago y Generar Comprobante
                    </Button>
                  </>
                ) : (
                  <div className="text-center py-8">
                    <Search className="h-12 w-12 text-gray-600 mx-auto mb-4" />
                    <p className="text-gray-400">Busque un miembro para procesar el pago</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
        <NotificationContainer />
      </div>
    )
  }

  if (currentPage === "edit-membership" && editingMembership) {
    return (
      <div className="min-h-screen bg-black text-white">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center gap-4 mb-8">
              <Button
                onClick={() => {
                  setCurrentPage("dashboard")
                  setActiveTab("membresias")
                  setEditingMembership(null)
                }}
                variant="outline"
                className="border-orange-500 text-orange-500 hover:bg-orange-500 hover:text-black"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Volver
              </Button>
              <h1 className="text-3xl font-bold text-orange-500">Editar Membresía</h1>
            </div>

            <Card className="bg-gray-900 border-gray-800">
              <CardHeader>
                <CardTitle className="text-orange-500">Modificar Membresía</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Nombre de la Membresía</label>
                    <Input
                      value={editingMembership.nombre}
                      onChange={(e) =>
                        setEditingMembership({
                          ...editingMembership,
                          nombre: e.target.value,
                        })
                      }
                      className="bg-gray-800 border-gray-700 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Precio (S/.)</label>
                    <Input
                      type="number"
                      value={editingMembership.precio}
                      onChange={(e) =>
                        setEditingMembership({
                          ...editingMembership,
                          precio: Number.parseFloat(e.target.value) || 0,
                        })
                      }
                      className="bg-gray-800 border-gray-700 text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Descripción</label>
                  <textarea
                    value={editingMembership.descripcion}
                    onChange={(e) =>
                      setEditingMembership({
                        ...editingMembership,
                        descripcion: e.target.value,
                      })
                    }
                    className="w-full p-3 bg-gray-800 border border-gray-700 rounded-lg text-white resize-none"
                    rows={3}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Días Permitidos</label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"].map((dia) => (
                      <label key={dia} className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingMembership.diasPermitidos.includes(dia)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setEditingMembership({
                                ...editingMembership,
                                diasPermitidos: [...editingMembership.diasPermitidos, dia],
                              })
                            } else {
                              setEditingMembership({
                                ...editingMembership,
                                diasPermitidos: editingMembership.diasPermitidos.filter((d) => d !== dia),
                              })
                            }
                          }}
                          className="rounded border-gray-600 text-orange-500 focus:ring-orange-500"
                        />
                        <span className="text-sm text-gray-300 capitalize">{dia}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Hora de Inicio</label>
                    <Input
                      type="time"
                      value={editingMembership.horariosPermitidos.inicio}
                      onChange={(e) =>
                        setEditingMembership({
                          ...editingMembership,
                          horariosPermitidos: {
                            ...editingMembership.horariosPermitidos,
                            inicio: e.target.value,
                          },
                        })
                      }
                      className="bg-gray-800 border-gray-700 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Hora de Fin</label>
                    <Input
                      type="time"
                      value={editingMembership.horariosPermitidos.fin}
                      onChange={(e) =>
                        setEditingMembership({
                          ...editingMembership,
                          horariosPermitidos: {
                            ...editingMembership.horariosPermitidos,
                            fin: e.target.value,
                          },
                        })
                      }
                      className="bg-gray-800 border-gray-700 text-white"
                    />
                  </div>
                </div>

                <div className="flex gap-4 pt-6">
                  <Button
                    onClick={() => {
                      // Update membership in the array
                      const updatedMembresias = tiposMembresia.map((m) =>
                        m.id === editingMembership.id ? editingMembership : m,
                      )
                      setTiposMembresia(updatedMembresias)
                      localStorage.setItem("tiposMembresia", JSON.stringify(updatedMembresias))

                      showNotification(
                        "success",
                        "Membresía Actualizada",
                        "La membresía se ha actualizado correctamente",
                      )
                      setCurrentPage("dashboard")
                      setActiveTab("membresias")
                      setEditingMembership(null)
                    }}
                    className="flex-1 bg-orange-500 hover:bg-orange-600 text-black font-medium"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Guardar Cambios
                  </Button>
                  <Button
                    onClick={() => {
                      setCurrentPage("dashboard")
                      setActiveTab("membresias")
                      setEditingMembership(null)
                    }}
                    variant="outline"
                    className="flex-1 border-gray-600 text-gray-300 hover:bg-gray-800"
                  >
                    Cancelar
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  // If no page matches, redirect to home
  return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-orange-500 mb-4">Página no encontrada</h1>
        <Button onClick={() => setCurrentPage("home")} className="bg-orange-500 hover:bg-orange-600 text-black">
          Volver al Inicio
        </Button>
      </div>
      <NotificationContainer />
    </div>
  )
}
