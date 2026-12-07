import type { LanguageCode } from "@/types/civic";

export const TRANSLATIONS = {
  en: {
    homeHeaderTitle: "Report a Civic Issue",
    reportsHeaderTitle: "Civic Reports & Map",
    headerSubtitle: "Tuguegarao City Action Center",
    langToggle: "PH FIL",
    installApp: "Install App",
    tabHome: "Home",
    tabReports: "Reports",

    // Home Form
    photoSection: "1. PHOTO EVIDENCE",
    cameraOnly: "Camera Only",
    openCameraTitle: "Open Camera to Capture Issue",
    openCameraSubtitle: "Live capture ensures verified timestamp & location",
    retakePhoto: "Retake Photo",
    removePhoto: "Remove",
    photoAttached: "Photo Evidence Captured",
    tapToPreview: "Tap thumbnail to inspect",
    categorySection: "2. ISSUE CATEGORY",
    targetSla: "Target SLA",
    selectCategory: "Select an issue category",
    locationSection: "3. LOCATION & BARANGAY",
    useMyLocation: "Use my location",
    dragMapHint: "Drag map to position pin",
    autoDetected: "Auto-detected",
    manualOverride: "Manual override",
    outsideBarangays: "Location outside mapped barangays — please select manually",
    selectBarangayPlaceholder: "Select barangay...",
    searchBarangayPlaceholder: "Search 49 barangays...",
    noBarangayFound: "No matching barangay found.",
    changeBarangay: "Change",
    resetToPinned: "Reset to pinned location",
    barangaySubtext: "Tuguegarao City (49 Barangays GIS)",
    fullscreenMapTitle: "Pin Exact Issue Location",
    confirmPinLocation: "Use This Pinned Location",
    descriptionSection: "4. DESCRIPTION",
    optionalLabel: "Optional",
    descriptionPlaceholder: "Add landmarks, street name, or hazard notes...",
    mobileSection: "5. MOBILE NUMBER",
    requiredLabel: "Required",
    mobilePlaceholder: "09175550192",
    mobileHelper:
      "No sign-up required. Used for SMS status updates and repair verification prompts.",
    submitReport: "Submit Report",
    offlineSubmitLabel: "Offline — Draft Saved Locally",
    offlineToastTitle: "You are offline",
    offlineToastDesc: "Your photo, pin, and form fields are saved locally.",
    onlineToastTitle: "Back online",
    onlineToastDesc: "Your locally saved draft is ready to submit.",

    // Deduplication
    dedupTitle: "Similar Open Report Nearby",
    dedupDesc:
      "An open report in this category already exists within 15 meters. Confirm it instead of creating a duplicate pin.",
    dedupConfirmBtn: "Upvote / Confirm Existing Report",
    dedupCancelBtn: "Adjust Map Pin",
    dedupSuccessToast: "Report confirmed! Confirmation count updated.",

    // Confirmation Modal
    reportSubmittedTitle: "Report Submitted!",
    reportSubmittedSubtitle:
      "Sent to Tuguegarao City Action Center for verification.",
    yourTrackingNumber: "YOUR TRACKING NUMBER",
    trackOnReportsMap: "Track Status on Reports Map",

    // Reports Tab
    searchPlaceholder: "Enter Ticket Number (e.g. TUG-2026-0142)",
    yourPinLegend: "Your Pin",
    verifyLegend: "Verify",
    yourReportBadge: "Your Report",
    citizensConfirmed: "citizens confirmed",
    citizenConfirmedSingular: "citizen confirmed",
    upvoteReportBtn: "Upvote / Confirm Issue",
    photographicTrail: "PHOTOGRAPHIC TRAIL",
    beforePhoto: "Before Photo",
    afterProof: "After Proof",
    awaitingAfterPhoto: "Awaiting After-Photo",
    ticketDeclined: "Ticket Declined",
    statusTimeline: "STATUS TIMELINE",
    reviewerNoteTitle: "Action Center Reviewer Note:",
    verifyBannerTitle: "Repair Reported Complete — Verify Fix?",
    verifyBannerBtn: "Upload After-Photo & Verify",
    disputeBannerBtn: "Issue Not Fixed? Dispute & Reopen",
    noTicketFound: "No ticket found matching that ID.",
    explorePrompt: "Drag or zoom map to explore",
    selectQuickOrPin:
      "Tap a pin on the map, select a recent chip above, or search by ticket number.",
    moreChips: "more",
    showLessChips: "Show less",
  },
  fil: {
    homeHeaderTitle: "Mag-ulat ng Isyu",
    reportsHeaderTitle: "Mga Ulat at Mapa",
    headerSubtitle: "Tuguegarao City Action Center",
    langToggle: "EN ENG",
    installApp: "I-install",
    tabHome: "Home",
    tabReports: "Mga Ulat",

    // Home Form
    photoSection: "1. LARAWAN NG ISYU",
    cameraOnly: "Kamera Lamang",
    openCameraTitle: "Buksan ang Kamera upang Kunan ang Isyu",
    openCameraSubtitle:
      "Tinitiyak ng live capture ang tamang oras at lokasyon",
    retakePhoto: "Kunan Muli",
    removePhoto: "Alisin",
    photoAttached: "Nakunan na ang Larawan",
    tapToPreview: "Pindutin ang larawan para makita",
    categorySection: "2. KATEGORYA NG ISYU",
    targetSla: "Target na SLA",
    selectCategory: "Pumili ng kategorya ng isyu",
    locationSection: "3. LOKASYON AT BARANGAY",
    useMyLocation: "Gamitin ang lokasyon",
    dragMapHint: "Igalaw ang mapa para ituro ang pin",
    autoDetected: "Kusang natukoy",
    manualOverride: "Pinili nang mano-mano",
    outsideBarangays:
      "Nasa labas ng mga barangay — pakipili nang mano-mano",
    selectBarangayPlaceholder: "Pumili ng barangay...",
    searchBarangayPlaceholder: "Maghanap sa 49 na barangay...",
    noBarangayFound: "Walang nahanap na barangay.",
    changeBarangay: "Palitan",
    resetToPinned: "Ibalik sa lokasyon ng pin",
    barangaySubtext: "Lungsod ng Tuguegarao (49 Barangays GIS)",
    fullscreenMapTitle: "Itakda ang Eksaktong Lokasyon",
    confirmPinLocation: "Gamitin ang Lokasyong Ito",
    descriptionSection: "4. PAGLALARAWAN",
    optionalLabel: "Opsyonal",
    descriptionPlaceholder:
      "Magdagdag ng palatandaan, kalye, o detalye ng panganib...",
    mobileSection: "5. NUMERO NG MOBILE",
    requiredLabel: "Kinakailangan",
    mobilePlaceholder: "09175550192",
    mobileHelper:
      "Walang sign-up. Ginagamit para sa SMS updates at pag-verify ng pagkukumpuni.",
    submitReport: "Ipasa ang Ulat",
    offlineSubmitLabel: "Offline — Nai-save ang Draft",
    offlineToastTitle: "Ikaw ay offline",
    offlineToastDesc:
      "Ang larawan, pin, at mga sagot ay nai-save muna sa device.",
    onlineToastTitle: "Nakakonekta na muli",
    onlineToastDesc: "Handa nang ipasa ang nai-save mong draft.",

    // Deduplication
    dedupTitle: "May Katulad na Ulat sa Malapit",
    dedupDesc:
      "May bukas na ulat sa parehong kategorya sa loob ng 15 metro. Kumpirmahin na lamang ito sa halip na gumawa ng bagong pin.",
    dedupConfirmBtn: "I-upvote / Kumpirmahin ang Ulat",
    dedupCancelBtn: "Ayusin ang Pin sa Mapa",
    dedupSuccessToast: "Nakumpirma ang ulat! Nadagdagan ang bilang.",

    // Confirmation Modal
    reportSubmittedTitle: "Naipasa ang Ulat!",
    reportSubmittedSubtitle:
      "Ipinadala sa Tuguegarao City Action Center para sa beripikasyon.",
    yourTrackingNumber: "IYONG TRACKING NUMBER",
    trackOnReportsMap: "Suriin ang Status sa Mapa",

    // Reports Tab
    searchPlaceholder: "Ilagay ang Ticket Number (hal. TUG-2026-0142)",
    yourPinLegend: "Ulat Mo",
    verifyLegend: "I-verify",
    yourReportBadge: "Ulat Mo",
    citizensConfirmed: "mamamayan ang nagkumpirma",
    citizenConfirmedSingular: "mamamayan ang nagkumpirma",
    upvoteReportBtn: "I-upvote / Kumpirmahin",
    photographicTrail: "MGA LARAWANG EBIDENSYA",
    beforePhoto: "Larawan Bago",
    afterProof: "Patunay Pagkatapos",
    awaitingAfterPhoto: "Naghihintay ng After-Photo",
    ticketDeclined: "Tinanggihan ang Ticket",
    statusTimeline: "KASAYSAYAN NG STATUS",
    reviewerNoteTitle: "Puna ng Action Center Reviewer:",
    verifyBannerTitle: "Iniulat na Tapos Na — I-verify ang Ayos?",
    verifyBannerBtn: "Mag-upload ng After-Photo at I-verify",
    disputeBannerBtn: "Hindi Pa Ayos? Tutulan at Buksan Muli",
    noTicketFound: "Walang nahanap na ticket para sa numerong iyan.",
    explorePrompt: "Igalaw o i-zoom ang mapa para maghanap",
    selectQuickOrPin:
      "Pindutin ang pin sa mapa, pumili sa itaas, o maghanap gamit ang ticket number.",
    moreChips: "pa",
    showLessChips: "Itago",
  },
} as const;

export function t(lang: LanguageCode) {
  return TRANSLATIONS[lang];
}
