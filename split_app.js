const fs = require('fs');
const path = require('path');

const appJsx = fs.readFileSync('frontend/src/App.jsx', 'utf8');
const lines = appJsx.split('\n');

function extractLines(start, end) {
  // 1-indexed to 0-indexed, end is inclusive
  return lines.slice(start - 1, end).join('\n');
}

// Ensure pages dir exists
if (!fs.existsSync('frontend/src/pages')) {
  fs.mkdirSync('frontend/src/pages');
}

// 1. Dashboard is already created.

// 2. CreateEvent
// Let's find the start of CreateEvent
const createEventStart = lines.findIndex(l => l.startsWith('function CreateEvent(')) + 1;
const eventDetailsStart = lines.findIndex(l => l.startsWith('function EventDetails(')) + 1;
const trackDetailsStart = lines.findIndex(l => l.startsWith('function TrackDetails(')) + 1;
const sessionChairConsoleStart = lines.findIndex(l => l.startsWith('function SessionChairConsole(')) + 1;
const appRoutesStart = lines.findIndex(l => l.startsWith('function EditEventWrapper(')) + 1;

fs.writeFileSync('frontend/src/pages/CreateEvent.jsx',
`import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE } from "../constants.js";\n\n` + extractLines(createEventStart, eventDetailsStart - 2)
);

fs.writeFileSync('frontend/src/pages/EventDetails.jsx',
`import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { API_BASE } from "../constants.js";
import TrackDetails from "./TrackDetails.jsx";\n\n` + extractLines(eventDetailsStart, trackDetailsStart - 2)
);

fs.writeFileSync('frontend/src/pages/TrackDetails.jsx',
`import React, { useState, useEffect, useRef } from "react";
import { API_BASE, ASSESSMENT_CRITERIA } from "../constants.js";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";\n\n` + extractLines(trackDetailsStart, lines.findIndex(l => l.startsWith('/* ------------------------ Session Chair Console')) - 1)
);

fs.writeFileSync('frontend/src/pages/SessionChairConsole.jsx',
`import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE, ASSESSMENT_CRITERIA } from "../constants.js";
import Header from "../components/Header.jsx";
import TrackCard from "../components/TrackCard.jsx";
import AssessmentModal from "../components/AssessmentModal.jsx";
import AssessmentSummary from "../components/AssessmentSummary.jsx";\n\n` + extractLines(sessionChairConsoleStart, appRoutesStart - 2)
);

console.log("Extraction complete!");
