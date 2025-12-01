/*
 *  Copyright 2024-2025 NXP
 *
 *  NXP Proprietary. This software is owned or controlled by NXP and may only be
 *  used strictly in accordance with the applicable license terms.  By expressly
 *  accepting such terms or by downloading, installing, activating and/or
 *  otherwise using the software, you are agreeing that you have read, and that
 *  you agree to comply with and are bound by, such license terms.  If you do not
 *  agree to be bound by the applicable license terms, then you may not retain,
 *  install, activate or otherwise use the software.
 */
 
/*
 * mcu.js
 *
 * v2.0.0
 *
 * Javascript file for the UBX100 FreeMASTER evaluation GUI application.
 */

const MAX_PORTS_TO_SEARCH = 99
const MIN_SOFTWARE_VERSION = 2
const EXPECTED_IDENTIFIER = 0xd3f8

const COUNTERPOSITION = 41

// States corresponding to C Program (State machine) in MCU
const States = Object.freeze({
    STATE_ERROR:                    0,
    STATE_IDLE:                     1,
    STATE_SEND_COMMAND:             2,
    STATE_SENDING:                  3,
    STATE_RECEIVE_COMMAND:          4,
    STATE_RECEIVING:                5,
    STATE_RX_DONE:                  6,
    STATE_SET_MODE:                 7,
    STATE_ABORT_RX:                 8,
    STATE_RSSI_TX_START:            9,
    STATE_RSSI_TX:                 10,
    STATE_RSSI_RX_INIT:            11,
    STATE_RSSI_RX:                 12,
    STATE_RSSI_RX_DONE:            13,
    STATE_RSSI_RX_TIMEOUT:         14,
    STATE_RSSI_RECEIVE_COMMAND:    15,
    STATE_RESET_HARD_PHYSICAL:     16,
    STATE_CONT_PRND_TX_COMMAND:    17,
    STATE_CONT_PRND_TX:            18,
    STATE_CW_COMMAND:              19,
    STATE_CW:                      20,
    STATE_CONT_PRND_WAVE_COMMAND:  21,
    STATE_CONT_PRND_WAVE:          22
})


const WmbusModes = Object.freeze({
    WMBUS_MODE_S_METER: 0,
    WMBUS_MODE_T_METER: 1,
    WMBUS_MODE_C_METER: 2,
    WMBUS_MODE_S_OTHER: 3,
    WMBUS_MODE_T_OTHER: 4,
    WMBUS_MODE_C_OTHER: 5,
})

const WmbusModeStrings = Object.freeze({
    [WmbusModes.WMBUS_MODE_S_METER]: "S Meter",
    [WmbusModes.WMBUS_MODE_T_METER]: "T Meter",
    [WmbusModes.WMBUS_MODE_C_METER]: "C Meter",
    [WmbusModes.WMBUS_MODE_S_OTHER]: "S Other",
    [WmbusModes.WMBUS_MODE_T_OTHER]: "T Other",
    [WmbusModes.WMBUS_MODE_C_OTHER]: "C Other"
})
  

const WmbusFrameTypes = Object.freeze({
    WMBUS_FRAME_TYPE_A: 0,
    WMBUS_FRAME_TYPE_B: 1
})

const CRC_OK_COLOR = "#339933"
const CRC_NOK_COLOR = "#ff0000"

// Debug flags
const DEBUG_LIST_TSA_COUNT = false
const DEBUG_LIST_TSA = false
const DEBUG_SHOW_OPEN_PORTS = false
const DEBUG_LIST_OPEN_PORTS = false
const DEBUG_SHOW_SOFTWARE_VERSION = false
const DEBUG_SHOW_IDENTIFYER = false
const DEBUG_LOG_RSSI_DATA = false

const DEBUG_SHOW_ERR_STOP_COM = false
const DEBUG_SHOW_ERR_SEARCH_BOARD = false
const DEBUG_SHOW_ERR_CONNECT_BOARD = false
const DEBUG_SHOW_ERR_SEND = false
const DEBUG_SHOW_ERR_RECEIVE = false
const DEBUG_SHOW_ERR_RSSI_RECEIVE = false
const DEBUG_SHOW_ERR_CONT_P_RND_TX = false
const DEBUG_SHOW_ERR_CW = false
const DEBUG_SHOW_ERR_ABORT = false
const DEBUG_SHOW_ERR_FRAME_LENGTH = false

// Global variables
var Pcm = new Array(2)
var PortSelector
var ModeSelector
var TxDataField
var TxFormatRadio
var SendButton
var RxDataField
var RxFormatRadio
var RssiField
var PayloadLengthField
var ReceiveButton
var ConstTransmissionButton
var ConstReceptionButton
var AbortRSSIButton
var FramecountField
var PeriodField
var AvgRSSIField
var PERField
var RecFramesField
var ConstPRndTxButton
var ConstPRndWaveButton
var CwButton
var TxFreqField
var RxFreqField
var PowerField
var AbortDbgButton
var RXdata = [[], []]
var TXdata = [[], []]
var CheckInterval = [null, null]
var AbortRSSIFlag = false
var RSSIHistory = [[/*Counter*/], [/*RSSI*/], [/*PER*/], [/*Raw data*/]]
var SnifferHistory = [[/*Timestamp*/], [/*RSSI*/], [/*Mode*/], [/*Format*/], [/*Length*/], [/*L-Field*/], [/*C-Field*/], [/*M-Field*/], [/*Manufacturer*/], [/*A-Field*/], [/*CRC*/], [/*CI-Field*/], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [/*Raw-Data*/]]
var StartSniffingButton
var AbortSniffingButton
var ExportSnifferButton

// Plotting Variables
var Cnt = 0
var RSSIChart

// Sniffer Table Varriables
var datatable
var dataSet = []

// Create communication objects and get HTML fields
$(document).ready(function() {
    RunWaitMe("#page")

    datatable = new DataTable('#sniffer_data', {
		ordering: false,
		paging: false,
		searching: false,
		info: false,
		autoWidth: false,
		fixedColumns: true,
		"columnDefs": [
		  { "width": "170px", "targets": 0 },
		  { "width": "40px", "targets": 1 },
          { "width": "60px", "targets": 2 },
          { "width": "70px", "targets": 3 },
		  { "width": "80px", "targets": 4 },
          { "width": "60px", "targets": 5 },
          { "width": "120px", "targets": 6 },
          { "width": "225px", "targets": 7 },
          { "width": "80px", "targets": 8 },
          { "width": "70px", "targets": 9 },
          { "width": "100px", "targets": 10 },
		],
		columns: [
			{ title: 'Timestamp' },
			{ title: 'RSSI' },
            { title: 'Mode' },
            { title: 'Format' },
			{ title: 'L-Field (Length)' },
            { title: 'C-Field' },
            { title: 'M-Field' },
            { title: 'A-Field' },
            { title: 'CRC' },
            { title: 'CI-Field' },
            { title: 'Data' }
		],
		data: dataSet
	})

    
$('#sniffer_data tbody').on('click', 'td:nth-child(11)', function () {
    const table = $('#sniffer_data').DataTable();
    const rowData = table.row($(this).closest('tr')).data();
  
    let modalHtml = '';

    for (let i = 11; i <= 25; i++) {     
        let dataBlock = rowData[i][0]
        let crc = rowData[i][1]

        if (rowData[i] != "") {
            modalHtml += `
                <p><strong>Data-field ${i - 10}:</strong>
                <div style="overflow-y: auto; background: #f8f8f8; padding: 10px; font-family: monospace;">
                ${dataBlock}
                <br>
                <small>CRC: ${crc}</small>
                </div></p>
            `;
        }
    }

    $('#modalContent').html(modalHtml);
  
    const modal = new bootstrap.Modal(document.getElementById('infoModal'));
    modal.show();
  });
  
    PortSelector = [document.getElementById("port1"), document.getElementById("port2")]
    ModeSelector = [document.getElementById("mode1"), document.getElementById("mode2")]
    TxDataField = [document.getElementById("txdata1"), document.getElementById("txdata2")]
    TxFormatRadio = [document.getElementById("txformat1"), document.getElementById("txformat2")]
    SendButton = [document.getElementById("send1"), document.getElementById("send2")]
    RxDataField = [document.getElementById("rxdata1"), document.getElementById("rxdata2")]
    RxFormatRadio = [document.getElementById("rxformat1"), document.getElementById("rxformat2")]
    RssiField = [document.getElementById("rssi1"), document.getElementById("rssi2")]
    PayloadLengthField = [document.getElementById("payload1"), document.getElementById("payload2")]
    ReceiveButton = [document.getElementById("receive1"), document.getElementById("receive2")]
    ConstTransmissionButton = [document.getElementById("constTransmit1_button"), document.getElementById("constTransmit2_button")]
    ConstReceptionButton = [document.getElementById("constReceive1_button"), document.getElementById("constReceive2_button")]
    AbortRSSIButton = [document.getElementById("abortRSSI1_button"), document.getElementById("abortRSSI2_button")]
    FramecountField = document.getElementById("framecount")
    PeriodField = document.getElementById("period")
    AvgRSSIField = document.getElementById("AvgRSSIField")
    PERField = document.getElementById("PERField")
    RecFramesField = document.getElementById("RecFramesField")
    ConstPRndTxButton = [document.getElementById("EN_PRand_TX_1"), document.getElementById("EN_PRand_TX_2")]
    ConstPRndWaveButton = [document.getElementById("EN_PRand_Wave_1"), document.getElementById("EN_PRand_Wave_2")]
    CwButton = [document.getElementById("EN_CW_1"), document.getElementById("EN_CW_2")]
    TxFreqField = [document.getElementById("Tx_Freq_1"), document.getElementById("Tx_Freq_2")]
    RxFreqField = [document.getElementById("Rx_Freq_1"), document.getElementById("Rx_Freq_2")]
    PowerField = [document.getElementById("Power_1"), document.getElementById("Power_2")]
    AbortDbgButton = [document.getElementById("abort_dbg_1"), document.getElementById("abort_dbg_2")]
    StartSniffingButton = [document.getElementById("startSniffing1_button"), document.getElementById("startSniffing2_button")]
    AbortSniffingButton = [document.getElementById("abortSniffing_1"), document.getElementById("abortSniffing_2")]
    ExportSnifferButton = document.getElementById("exportSniffer")
    Pcm[0] = new PCM("localhost:8090", OpenPcm2)

    RSSIChart = new Chart("RSSIChart", {
        type: "line",
        data: {
            datasets: [{
                yAxisID: "y",
                fill: false,
                label: "RSSI [dBm]",
                backgroundColor: "rgba(0,0,255,1.0)",
                borderColor: "rgba(0,0,255,0.1)"
            },
            {
                yAxisID: "y2",
                fill: false,
                label: "PER [%]",
                backgroundColor: "rgba(255,0,0,1.0)",
                borderColor: "rgba(255,0,0,0.1)"
            }]
        },
        options: {
            interaction: {
                mode: "index",
                intersect: false
            },
            plugins: {
                legend: {display: false},
                zoom: {
                    pan: {
                        enabled: true,
                        mode: "x",
                        threshold: 10
                    }
                }
            },
            scales: {
                y: {
                    suggestedMax: 10,
                    suggestedMin: -100,
                    display: true,
                    position: "left",
                    title: {
                        display: true,
                        color: "rgba(0,0,255,1.0)",
                        text: "RSSI [dBm]"
                    },
                    ticks: {
                        color: "rgba(0,0,255,1.0)"
                    }
                },
                y2: {
                    suggestedMax: 100,
                    suggestedMin: 0,
                    display: true,
                    position: "right",
                    grid: {
                      drawOnChartArea: false // only want the grid lines for one axis to show up
                    },
                    title: {
                        display: true,
                        color: "rgba(255,0,0,1.0)",
                        text:"PER [%]"
                    },
                    ticks: {
                        color: "rgba(255,0,0,1.0)"
                    }
                },
                x: {
                    type: "category",
                    title: {
                        display: true,
                        text: "Counter"
                    }
                }
            }
        }
    })

    addSnifferTestData()
})

// Open second communication object
async function OpenPcm2() {
    Pcm[1] = await new PCM("localhost:8091", ScanPorts)
}

// Scan for boards
async function ScanPorts() {
    // reset everything
    for (let i = 0; i <= 1; i++) {
        document.querySelectorAll("#port".concat(i + 1).concat(" option")).forEach(opt => {
            if (opt.value != 0) {
                PortSelector[i].removeChild(opt)
            }
        })
        $("#receive".concat(i+1).concat("_cell")).waitMe("hide")
        $("#constTransmit".concat(i+1).concat("_cell")).waitMe("hide")
        $("#constReceive".concat(i+1).concat("_cell")).waitMe("hide")
        $("#contprndtx".concat(i+1).concat("_cell")).waitMe("hide")
        $("#cw".concat(i+1).concat("_cell")).waitMe("hide")
        ModeSelector[i].disabled = true
        TxFreqField[i].disabled = true
        RxFreqField[i].disabled = true
        PowerField[i].disabled = true
        ReceiveButton[i].disabled = true
        ConstTransmissionButton[i].disabled = true
        ConstReceptionButton[i].disabled = true
        ConstPRndTxButton[i].disabled = true
        ConstPRndWaveButton[i].disabled = true
        CwButton[i].disabled = true
        AbortDbgButton[i].disabled = true
        AbortRSSIButton[i].disabled = true
        StartSniffingButton[i].disabled = true
        AbortSniffingButton[i].disabled = true
    }
    let found = []
    try {
        await Pcm[0].StopComm()
    } catch (error) {
        if (DEBUG_SHOW_ERR_STOP_COM) console.log(error)
    }
    try {
        await Pcm[1].StopComm()
    } catch (error) {
        if (DEBUG_SHOW_ERR_STOP_COM) console.log(error)
    }
    for (let i = 2; i < MAX_PORTS_TO_SEARCH + 1; i++) {
        try {
            result = await Pcm[0].StartComm("RS232;port=COM".concat(i).concat(";speed=115200;tmoRI=40;tmoRTM=40;tmoRTC=50;tmoWTM=40;tmoWTC=50"))
            if (DEBUG_SHOW_OPEN_PORTS) console.log("Communication port".concat(i).concat(" open."))
            // Read TSA Symbol List and get Symbol names
            let tsa = (await Pcm[0].ReadTSA()).data
            if (DEBUG_LIST_TSA_COUNT) console.log(tsa.count + " symbols extracted from TSA table.")
            if (DEBUG_LIST_TSA) {
                let index = 0
                do {
                    try {
                        let response = await Pcm[0].EnumSymbols(index)
                        console.log(response.data)
                        index = index + 1
                    } catch (err) {
                        break
                    }
                } while (true)
            }
            // Read Software Version and Identifier, if correct ->Add to Dropdown
            let version = (await Pcm[0].ReadUIntVariable("SoftwareVersion", 2)).data
            let identifier = (await Pcm[0].ReadUIntVariable("Identifier", 2)).data
            if (DEBUG_SHOW_SOFTWARE_VERSION) console.log("Software Version:" + version)
            if (DEBUG_SHOW_IDENTIFYER) console.log("Identifier:" + identifier.toString(16))
            if (version >= MIN_SOFTWARE_VERSION && identifier == EXPECTED_IDENTIFIER) {
                found.push(i)
                let option = document.createElement("option")
                option.text = "COM".concat(i)
                option.value = i
                await PortSelector[0].add(option)
                option = document.createElement("option")
                option.text = "COM".concat(i)
                option.value = i
                await PortSelector[1].add(option)
            }
        } catch (error) {
            if (DEBUG_SHOW_ERR_SEARCH_BOARD) console.log(error)
        }
    }
    if (DEBUG_LIST_OPEN_PORTS) console.log(found)
    $("#page").waitMe("hide")
}

// New scan on Ports (triggered by Button)
async function Rescan() {
    RunWaitMe("#page")
    await ScanPorts()
}

// Select a found board from dropdown and connect to freeMaster
async function ConnectBoard(board, COMPort) {
    RunWaitMe("#page")
    try {
        Pcm[board].StopComm()
    } catch (error) {

    }
    let other_board = board == 0 ? 1 : 0
    TxFreqField[board].disabled = true
    RxFreqField[board].disabled = true
    PowerField[board].disabled = true
    SendButton[board].disabled = true
    ReceiveButton[board].disabled = true
    ConstTransmissionButton[board].disabled = true
    ConstReceptionButton[board].disabled = true
    ModeSelector[board].disabled = true
    document.querySelectorAll("#port".concat(other_board + 1).concat(" option")).forEach(opt => {
        opt.disabled = false
    })
    if (COMPort == 0) {
        $("#page").waitMe("hide")
        return
    }
    try {
        await Pcm[board].StartComm("RS232;port=COM".concat(COMPort).concat(";speed=115200;tmoRI=40;tmoRTM=40;tmoRTC=50;tmoWTM=40;tmoWTC=50"))
        // Read TSA Symbol List and get Symbol names
        let tsa = (await Pcm[board].ReadTSA()).data
        if (DEBUG_LIST_TSA_COUNT) console.log(tsa.count + " symbols extracted from TSA table.")
        if (DEBUG_LIST_TSA) {
            let index = 0
            do {
                try {
                    let response = await Pcm[board].EnumSymbols(index)
                    console.log(response.data)
                    index = index + 1
                } catch (err) {
                    break
                }
            } while (true)
        }
        let length = (await Pcm[board].ReadUIntVariable("TxPayloadLength", 4)).data
        TXdata[board] = (await Pcm[board].ReadUIntArray("TxData", length, 1)).data
        let format = RxFormatRadio[board].querySelector("input[type='radio']:checked").value
        TxDataField[board].value = FormatData(TXdata[board], format)
        ModeSelector[board].value = (await Pcm[board].ReadUIntVariable("Mode", 1)).data
        TxFreqField[board].value = (await Pcm[board].ReadUIntVariable("TxFrequency", 4)).data
        RxFreqField[board].value = (await Pcm[board].ReadUIntVariable("RxFrequency", 4)).data
        PowerField[board].value = (await Pcm[board].ReadUIntVariable("Power", 1)).data
        document.querySelectorAll("#port".concat(other_board + 1).concat(" option")).forEach(opt => {
            if (opt.value == COMPort) {
                opt.disabled = true
            }
        })
    } catch (error) {
        if (DEBUG_SHOW_ERR_CONNECT_BOARD) console.log(error)
    }
    // Read Software Version, if correct Version->Add to Dropdown
    let version = (await Pcm[board].ReadUIntVariable("SoftwareVersion", 2)).data
    if (DEBUG_SHOW_SOFTWARE_VERSION) console.log("Software Version:" + version)
    if (DEBUG_SHOW_IDENTIFYER) console.log("Identifier:" + identifier.toString(16))
    ModeSelector[board].disabled = false
    TxFreqField[board].disabled = false
    RxFreqField[board].disabled = false
    PowerField[board].disabled = false
    SendButton[board].disabled = false
    ReceiveButton[board].disabled = false
    ConstTransmissionButton[board].disabled = false
    ConstReceptionButton[board].disabled = false
    ConstPRndTxButton[board].disabled = false
    ConstPRndWaveButton[board].disabled = false
    CwButton[board].disabled = false
    if (ModeSelector[board].value <= 5)
    {
        StartSniffingButton[board].disabled = false
    }
    $("#page").waitMe("hide")
}

// Set Wireless mBus-Mode (trigger corresponding state in MCU)
async function SetMode(board) {
    if (ModeSelector[board].value <= 5)
    {
        StartSniffingButton[board].disabled = false
    } else {
        StartSniffingButton[board].disabled = true
    }
    await Pcm[board].WriteUIntVariable("Mode", 4, ModeSelector[board].value)
    await WaitForIdle(board)
    await Pcm[board].WriteUIntVariable("State", 1, States.STATE_SET_MODE)
    TxFreqField[board].value = (await Pcm[board].ReadUIntVariable("TxFrequency", 4)).data
    RxFreqField[board].value = (await Pcm[board].ReadUIntVariable("RxFrequency", 4)).data
}

// Trigger transmission with set parameters (trigger corresponding state in MCU)
async function Send(board) {
    await Pcm[board].WriteUIntVariable("TxFrequency", 4, TxFreqField[board].value)
    await Pcm[board].WriteUIntVariable("Power", 1, PowerField[board].value)
    let format = TxFormatRadio[board].querySelector("input[type='radio']:checked").value
    TXdata[board] = DeFormatData(TxDataField[board].value, format)
    try {
        await Pcm[board].WriteUIntArray("TxData", 1, TXdata[board])
        await Pcm[board].WriteUIntVariable("TxPayloadLength", 4, TXdata[board].length)
        await WaitForIdle(board)
        $("#receive".concat(board+1).concat("_cell")).waitMe("hide")
        await Pcm[board].WriteUIntVariable("State", 1, States.STATE_SEND_COMMAND)
    }
    catch (error) {
        if(DEBUG_SHOW_ERR_SEND) console.log(error)
    }
}

// Trigger receprion with set parameters (trigger corresponing state in MCU)
async function Receive(board) {
    try {
        await WaitForIdle(board)
        await Pcm[board].WriteUIntVariable("RxFrequency", 4, RxFreqField[board].value)
        RunWaitMe("#receive".concat(board+1).concat("_cell"))
        await Pcm[board].WriteUIntVariable("State", 1, States.STATE_RECEIVE_COMMAND)
        CheckInterval[board] = window.setInterval(CheckForReception, 200, board)
    }
    catch (error) {
        if(DEBUG_SHOW_ERR_RECEIVE) console.log(error)
    }
}

// Enable continuous pseudo random wave
async function ContPRndWave(board) {
    try {
        await WaitForIdle(board)
        await Pcm[board].WriteUIntVariable("TxFrequency", 4, TxFreqField[board].value)
        await Pcm[board].WriteUIntVariable("Power", 1, PowerField[board].value)
        RunWaitMe("#contprndwave".concat(board+1).concat("_cell"))
        await Pcm[board].WriteUIntVariable("State", 1, States.STATE_CONT_PRND_WAVE_COMMAND)
        AbortDbgButton[board].disabled = false
    }
    catch (error) {
        if(DEBUG_SHOW_ERR_CONT_P_RND_TX) console.log(error)
    }
}

// Enable continuous pseudo random tx
async function ContPRndTx(board) {
    try {
        await WaitForIdle(board)
        await Pcm[board].WriteUIntVariable("TxFrequency", 4, TxFreqField[board].value)
        await Pcm[board].WriteUIntVariable("Power", 1, PowerField[board].value)
        RunWaitMe("#contprndtx".concat(board+1).concat("_cell"))
        await Pcm[board].WriteUIntVariable("State", 1, States.STATE_CONT_PRND_TX_COMMAND)
        AbortDbgButton[board].disabled = false
    }
    catch (error) {
        if(DEBUG_SHOW_ERR_CONT_P_RND_TX) console.log(error)
    }
}

// Enable continuous wave
async function Cw(board) {
    try {
        await WaitForIdle(board)
        RunWaitMe("#cw".concat(board+1).concat("_cell"))
        await Pcm[board].WriteUIntVariable("TxFrequency", 4, TxFreqField[board].value)
        await Pcm[board].WriteUIntVariable("Power", 1, PowerField[board].value)
        await Pcm[board].WriteUIntVariable("State", 1, States.STATE_CW_COMMAND)
        AbortDbgButton[board].disabled = false
    }
    catch (error) {
        if(DEBUG_SHOW_ERR_CW) console.log(error)
    }
}

// Set Idle-State in MCU (Abort TX/RX mode and wait for radio to return to Idle-State)
async function WaitForIdle(board) {
    clearInterval(CheckInterval[board])
    CheckInterval[board] = null
    await Pcm[board].WriteUIntVariable("State", 1, States.STATE_ABORT_RX)
    while ((await Pcm[board].ReadUIntVariable("State", 1)).data != States.STATE_IDLE);
    AbortDbgButton[board].disabled = true
    AbortRSSIButton[board].disabled = true
    AbortSniffingButton[board].disabled = true
    $("#receive".concat(board+1).concat("_cell")).waitMe("hide")
    $("#send".concat(board+1).concat("_cell")).waitMe("hide")
    $("#constTransmit".concat(board+1).concat("_cell")).waitMe("hide")
    $("#constReceive".concat(board+1).concat("_cell")).waitMe("hide")
    $("#contprndtx".concat(board+1).concat("_cell")).waitMe("hide")
    $("#contprndwave".concat(board+1).concat("_cell")).waitMe("hide")
    $("#cw".concat(board+1).concat("_cell")).waitMe("hide")
    $("#startSniffing".concat(board+1).concat("_cell")).waitMe("hide")
}

// Check if a frame has been received by the radio module (triggered cyclical while in reception mode)
async function CheckForReception(board) {
    if ((await Pcm[board].ReadUIntVariable("State", 1)).data == States.STATE_RX_DONE)
    {
        RssiField[board].value = (await Pcm[board].ReadIntVariable("RxRSSI", 4)).data
        let length = (await Pcm[board].ReadUIntVariable("RxPayloadLength", 4)).data
        PayloadLengthField[board].value = length
        RXdata[board] = (await Pcm[board].ReadUIntArray("RxData", length, 1)).data
        UpdateRXData(board)
        $("#receive".concat(board+1).concat("_cell")).waitMe("hide")
        clearInterval(CheckInterval[board])
        CheckInterval[board] = null
        await WaitForIdle(board)
    }
}

// Initialize cyclic reception and start receiving
async function StartRSSIMeasurement(board) {
    ChartClear(RSSIChart)
    await WaitForIdle(board)
    await Pcm[board].WriteUIntVariable("RxFrequency", 4, RxFreqField[board].value)
    RunWaitMe("#constReceive".concat(board+1).concat("_cell"))
    Cnt = 0
    RSSIHistory = [[], [], [], []]
    SnifferHistory = [[], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], []]
    AvgRSSIField.value = ""
    RecFramesField.value = ""
    await Pcm[board].WriteUIntVariable("Framecount", 4, FramecountField.value)
    await Pcm[board].WriteUIntVariable("TxPeriod", 4, PeriodField.value)
    await Pcm[board].WriteUIntVariable("State", 1, States.STATE_RSSI_RX_INIT)
    while ((await Pcm[board].ReadUIntVariable("State", 1)).data != States.STATE_IDLE);
    RssiMeasurement(board)
}

// Start continuous reception for RSSI Measurement
async function RssiMeasurement(board) {
    try {
        AbortRSSIButton[board].disabled = false
        await Pcm[board].WriteUIntVariable("State", 1, States.STATE_RSSI_RECEIVE_COMMAND)
        CheckInterval[board] = window.setInterval(CheckForReceptionRSSI, 100, board)
        }
        catch (error) {
            if(DEBUG_SHOW_ERR_RSSI_RECEIVE) console.log(error)
        }
}

// Get RSSI during RSSI measurement
async function CheckForReceptionRSSI(board) {
    if ((await Pcm[board].ReadUIntVariable("State", 1)).data == States.STATE_RSSI_RX_DONE)
    {
        let rssiLocal = (await Pcm[board].ReadIntVariable("RxRSSI", 4)).data
        let length = (await Pcm[board].ReadUIntVariable("RxPayloadLength", 4)).data
        let frameLocal = (await Pcm[board].ReadUIntArray("RxData", length, 1)).data
        UpdateRXData(board)
        clearInterval(CheckInterval[board])
        CheckInterval[board] = null
        Cnt = Cnt + 1
        AvgRSSIField.value = (RSSIHistory[1].reduce((a, b) => a + b, 0)/RSSIHistory[1].length).toFixed(2).concat(" dBm")
        let correctFrames = (await Pcm[board].ReadUIntVariable("CorrectFrames", 4)).data
        let incorrectFrames = (await Pcm[board].ReadUIntVariable("IncorrectFrames", 4)).data
        let per = 0
        if (correctFrames + incorrectFrames != 0)
        {
            per = 100*incorrectFrames/(correctFrames + incorrectFrames)
        }
        ChartAddData(RSSIChart, frameLocal[COUNTERPOSITION], rssiLocal, per)
        if (DEBUG_LOG_RSSI_DATA) console.log(frameLocal[COUNTERPOSITION].toString().concat(" S:").concat(incorrectFrames+correctFrames).concat(" I:").concat(incorrectFrames).concat(" C:").concat(correctFrames))
        RSSIHistory[0].push(frameLocal[COUNTERPOSITION])
        RSSIHistory[1].push(rssiLocal)
        RSSIHistory[2].push(per)
        RSSIHistory[3].push(frameLocal)
        PERField.value = per.toFixed(2).concat(" %")
        RecFramesField.value = Cnt
        if (Cnt == FramecountField.value)
        {
            await WaitForIdle(board)
            return
        }
        RssiMeasurement(board)
    }
    else if ((await Pcm[board].ReadUIntVariable("State", 1)).data == States.STATE_RSSI_RX_TIMEOUT)
    {
        let correctFrames = (await Pcm[board].ReadUIntVariable("CorrectFrames", 4)).data
        let incorrectFrames = (await Pcm[board].ReadUIntVariable("IncorrectFrames", 4)).data
        let per = 0
        if (correctFrames + incorrectFrames != 0)
        {
            per = 100*incorrectFrames/(correctFrames + incorrectFrames)
        }
        if (DEBUG_LOG_RSSI_DATA) console.log(" S:".concat(incorrectFrames+correctFrames).concat(" I:").concat(incorrectFrames).concat(" C:").concat(correctFrames))
        RSSIHistory[2].push(per)
        PERField.value = per.toFixed(2).concat(" %")
        WaitForIdle(board)
    }
}

// Start continuous transmission of frames for RSSI Measurement
async function ConstTransmission(board) {
    await WaitForIdle(board)
    await Pcm[board].WriteUIntVariable("TxFrequency", 4, TxFreqField[board].value)
    await Pcm[board].WriteUIntVariable("Power", 1, PowerField[board].value)
    AbortRSSIButton[board].disabled = false
    RunWaitMe("#constTransmit".concat(board+1).concat("_cell"))
    await Pcm[board].WriteIntVariable("TxPeriod", 4, PeriodField.value)
    await Pcm[board].WriteIntVariable("Framecount", 4, FramecountField.value)
    await Pcm[board].WriteUIntVariable("State", 1, States.STATE_RSSI_TX_START)
    CheckInterval[board] = window.setInterval(CheckForIdleRSSI, 100, board)
}

// Check if const. Transmission is done
async function CheckForIdleRSSI(board) {
    if ((await Pcm[board].ReadUIntVariable("State", 1)).data == States.STATE_IDLE)
    {
        $("#constTransmit".concat(board+1).concat("_cell")).waitMe("hide")
        clearInterval(CheckInterval[board])
        CheckInterval[board] = null
        WaitForIdle(board)
    }
}

// Start sniffing
async function StartSniffing(board) {
    await WaitForIdle(board)
    await Pcm[board].WriteUIntVariable("RxFrequency", 4, RxFreqField[board].value)
    AbortSniffingButton[board].disabled = false
    RunWaitMe("#startSniffing".concat(board+1).concat("_cell"))
    await Pcm[board].WriteUIntVariable("State", 1, States.STATE_RECEIVE_COMMAND)
    CheckInterval[board] = window.setInterval(CheckForFrame, 100, board)
}

function ClearSniffer() {
    SnifferHistory = [[], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], []]
    dataSet = []
    updateSnifferTable()
    ExportSnifferButton.disabled = true
}

// Convert and download RSSI-Values and frames
function ExportSniffer() {
    let csv = SnifferArrayToCsv(SnifferHistory)
    DownloadBlob(csv, "Sniffer_Data.csv","text/csvcharset=utf-8")
}

//Convert a 2D array into a CSV string
function SnifferArrayToCsv(data){
    let out = JSON.parse(JSON.stringify(data))
    out[0] = out[0].map(value => `"${value}"`.replace(/,/g, ""))
    // Add headlines

    out[0].unshift("Time")
    out[1].unshift("RSSI")
    out[2].unshift("Mode")
    out[3].unshift("Format")
    out[4].unshift("Length")
    out[5].unshift("L-Field")
    out[6].unshift("C-Field")
    out[7].unshift("M-Field")
    out[8].unshift("Manufacturer Code")
    out[9].unshift("A-Field")
    out[10].unshift("CRC")
    out[11].unshift("CI-Field")
    out[12].unshift("Data Field 1")
    out[13].unshift("CRC Field 1")
    out[14].unshift("Data Field 2")
    out[15].unshift("CRC Field 2")
    out[16].unshift("Data Field 3")
    out[17].unshift("CRC Field 3")
    out[18].unshift("Data Field 4")
    out[19].unshift("CRC Field 4")
    out[20].unshift("Data Field 5")
    out[21].unshift("CRC Field 5")
    out[22].unshift("Data Field 6")
    out[23].unshift("CRC Field 6")
    out[24].unshift("Data Field 7")
    out[25].unshift("CRC Field 7")
    out[26].unshift("Data Field 8")
    out[27].unshift("CRC Field 8")
    out[28].unshift("Data Field 9")
    out[29].unshift("CRC Field 9")
    out[30].unshift("Data Field 10")
    out[31].unshift("CRC Field 10")
    out[32].unshift("Data Field 11")
    out[33].unshift("CRC Field 11")
    out[34].unshift("Data Field 12")
    out[35].unshift("CRC Field 12")
    out[36].unshift("Data Field 13")
    out[37].unshift("CRC Field 13")
    out[38].unshift("Data Field 14")
    out[39].unshift("CRC Field 14")
    out[40].unshift("Data Field 15")
    out[41].unshift("CRC Field 15")
    out[42].unshift("Data Field 16")
    out[43].unshift("CRC Field 16")
    out[44].unshift("RAW Data")

    // Transpose Array
    out = out[0].map((col, i) => out.map(row => row[i]))
    // Return string
    return "sep=,\r\n" + out.map(row =>
      row
      .join(",")  // comma-separated
    ).join("\r\n")  // rows starting on new lines
}

// Check if the sniffer has received anything
async function CheckForFrame(board) {
    if ((await Pcm[board].ReadUIntVariable("State", 1)).data == States.STATE_RX_DONE)
    {
        //clearInterval(CheckInterval[board])
        CheckInterval[board] = null

        let rssiLocal = (await Pcm[board].ReadIntVariable("RxRSSI", 4)).data
        let length = (await Pcm[board].ReadUIntVariable("RxPayloadLength", 4)).data
        let frameLocal = (await Pcm[board].ReadUIntArray("RxData", length, 1)).data
        let frameType = (await Pcm[board].ReadUIntVariable("RxFrameType", 1)).data

        if(frameLocal.length == 0) return

        processFrame(rssiLocal, ModeSelector[board].value, frameType, frameLocal)

        await Pcm[board].WriteUIntVariable("State", 1, States.STATE_RECEIVE_COMMAND)
    }
}

// Abort function
async function Abort(board) {
    try {
        await WaitForIdle(board)
    }
    catch (error) {
        if (DEBUG_SHOW_ERR_ABORT) console.log(error)
    }
}

// Display the received data and reformat
function UpdateRXData(board) {
    let format = RxFormatRadio[board].querySelector("input[type='radio']:checked").value
    RxDataField[board].value = FormatData(RXdata[board], format)
}

// Display the data to be transmitted and reformat
function UpdateTXData(board) {
    let format = TxFormatRadio[board].querySelector("input[type='radio']:checked").value
    let oldFormat
    if (format == "Hex")
    {
        oldFormat = "String"
    } else {
        oldFormat = "Hex"
    }
    let arrayData = DeFormatData(TxDataField[board].value, oldFormat)
    TxDataField[board].value = FormatData(arrayData, format)
}

// Format TX/RX data as Decimal, Hexadecimal or String representation
function FormatData(data, format) {
    switch (format) {
        case "Hex":
            return data.map(byte => byte.toString(16).padStart(2, "0").toUpperCase()).join(" ")
        case "String":
            return data.map(byte => String.fromCharCode(byte)).join("")
    }
}

// Deformat TX/RX data from decimal, hexadecimal or string representation to Char Array
function DeFormatData(data, format) {
    switch (format) {
        case "Hex":
            data = data.replace(/[^a-fA-F0-9]/g, "")
            let hexArray = data.match(/.{1,2}/g) || []
            return hexArray.map(byte => parseInt(byte, 16))
        case "String":
            return Array.from(data).map(char => char.charCodeAt(0))
    }
}

// Loading screen for entire page or individual cells
function RunWaitMe(location) {
    $(location).waitMe({
        //none, rotateplane, stretch, orbit, roundBounce, win8,
        //win8_linear, ios, facebook, rotation, timer, pulse,
        //progressBar, bouncePulse, bounce or img
        effect: "bounce",
        //place text under the effect (string).
        text: "",
        //background for container (string).
        bg: "rgba(255,255,255,0.7)",
        //color for background animation and text (string).
        color: "#ffb500",
        //max size
        maxSize: "",
        //or "horizontal"
        textPos: "vertical",
        //font size
        fontSize: ""
    })
}

function ChartAddData(chart, label, rssi, per) {
    chart.data.labels.push(label)
    chart.data.datasets[0].data.push(rssi)
    chart.data.datasets[1].data.push(per)
    let totalValues = chart.data.labels.length
    let start = 0
    let end = totalValues - 1
    if (totalValues > 20)
    {
        start = totalValues - 20 - 1
    }
    chart.options.scales.x.min = start
        chart.options.scales.x.max = end
    chart.update()
}

function ChartClear(chart) {
    chart.data.labels = []
    chart.data.datasets.forEach((dataset) => {
        dataset.data = []
    })
    chart.update()
}


// Convert and download RSSI-Values and frames
function RssiExportCSV() {
    let csv = RssiArrayToCsv(RSSIHistory)
    DownloadBlob(csv, "RSSI_Data.csv","text/csvcharset=utf-8")
}

//Convert a 2D array into a CSV string
function RssiArrayToCsv(data){
    let out = [[], [], [], []]
    // Add Data
    out[0] = data[0].map(String) // Counter
    out[1] = data[1].map(String) // RSSI
    data[2].forEach((element, i) => out[2][i] = element.toFixed(2)) // PER
    data[3].forEach((element, i) => out[3][i] = element.map(n => n.toString(16).padStart(2, "0").toUpperCase()).join(" ")) // Raw data
    console.log(out)
    // Add headlines
    out[0].unshift("Counter")
    out[1].unshift("RSSI")
    out[2].unshift("PER")
    out[3].unshift("Raw data")
    // Transpose Array
    out = out[0].map((col, i) => out.map(row => row[i]))
    // Return string
    return out.map(row =>
      row
      .join(",")  // comma-separated
    ).join("\r\n")  // rows starting on new lines
}

  /**
 * Download contents as a file
 * Source: https://stackoverflow.com/questions/14964035/how-to-export-javascript-array-info-to-csv-on-client-side
 */
function DownloadBlob(content, filename, contentType) {
    // Create a blob
    let blob = new Blob([content], { type: contentType })
    let url = URL.createObjectURL(blob)

    // Create a link to download it
    let pom = document.createElement("a")
    pom.href = url
    pom.setAttribute("download", filename)
    pom.click()
}

function addSnifferTestData() {
	processFrame(-4, WmbusModes.WMBUS_MODE_S_METER, WmbusFrameTypes.WMBUS_FRAME_TYPE_A, [0x21, 0x44, 0x86, 0xCE, 0x01, 0x00, 0x00, 0x80, 0x23, 0x07, 0xCC, 0x8B, 0x8C, 0x20, 0x01, 0x7A, 0x01, 0x00, 0x00, 0x20, 0x1E, 0x2A, 0x3B, 0x44, 0x37, 0x96, 0x82, 0x1C, 0xC0, 0x33, 0xD4, 0x8A, 0x27, 0x53, 0x1B, 0x9F, 0x6C, 0xE0, 0xC1, 0x13])
    
    processFrame(3, WmbusModes.WMBUS_MODE_S_OTHER, WmbusFrameTypes.WMBUS_FRAME_TYPE_B, [0x51, 0x44, 0x86, 0xCE, 0x01, 0x00, 0x00, 0x80, 0x23, 0x07, 0x4F, 0x9C, 0x8C, 0x00, 0x00, 0x7A, 0x00, 0x00, 0x00, 0x00, 0x1E, 0x2A, 0x3B, 0x44, 0x37, 0x96, 0x82, 0x1C, 0xCF, 0xE8, 0x5E, 0xB3, 0x7D, 0x84, 0x6F, 0xA1, 0x2C, 0x47, 0xD4, 0x8A, 0x27, 0x53, 0x1B, 0x9F, 0x6C, 0xE0, 0x3A, 0x3A, 0x83, 0x29, 0x57, 0x6A, 0xE1, 0x4D, 0x9B, 0x7C, 0x9D, 0x35, 0xF4, 0x20, 0x7E, 0x89, 0x6A, 0x5F, 0x8F, 0x7B, 0xE3, 0x49, 0x72, 0x8D, 0x24, 0xB6, 0x53, 0x9F, 0x6D, 0x3F, 0x95, 0xC4, 0x18, 0x2A, 0x7E, 0x53, 0xD9, 0xEF, 0x5F, 0x87, 0x46, 0x2C, 0x3B, 0xD9, 0x71, 0xE0, 0x26, 0x22])
}

function updateSnifferTable() {
	datatable.clear()
    datatable.rows.add(dataSet)
	datatable.draw()
}

function processFrame(rssi, mode, frameType, data)
{
    let out = [[/*Timestamp*/], [/*RSII*/], [/*Mode*/], [/*Frame*/], [/*L-Field (Length)*/], [/*C-Field*/], [/*M-Field*/], [/*A-Field */], "N/A"/*CRC*/, [/*CI-Field*/], /*Data*/[], [], [], [], [], [], [], [], [], [], [], [], [], [], [], []]
    SnifferHistory[44].push(data.map(formatHex).join(' '))
    if (!checkFrameLength(data, frameType)) return; // Frame is to short!

    let l = data[0]
    
	out[0] = new Date().toLocaleString() //Timestamp
    SnifferHistory[0].push(out[0])
	out[1] = rssi.toString() // RSII
    SnifferHistory[1].push(out[1])
    out[2] = WmbusModeStrings[mode] // Mode
    SnifferHistory[2].push(out[2])
    out[4] = formatHex(l) + " (" + l.toString(10) + ")" //L-Field (Length)
    SnifferHistory[4].push(l.toString(10))
    SnifferHistory[5].push(formatHex(l))
    out[5] = formatHex(data[1]) // C-Field
    SnifferHistory[6].push(out[5])
    out[6] = formatHex(data[2]) + " " + formatHex(data[3]) + " (" + formatManufaktur([data[2], data[3]]) + ")" // M-Field
    SnifferHistory[7].push(formatHex(data[2]) + " " + formatHex(data[3]))
    SnifferHistory[8].push(formatManufaktur([data[2], data[3]]))
    out[7] = formatHex(data[4]) + " " + formatHex(data[5]) + " " + formatHex(data[6]) + " " +
                formatHex(data[7]) + " " + formatHex(data[8]) + " " + formatHex(data[9]) // A-Field 
    SnifferHistory[9].push(out[7])

    switch (frameType) {
        case WmbusFrameTypes.WMBUS_FRAME_TYPE_A:
            out[3] = "A";
            let crc = computeCRC(data.slice(0, 10))
            let color
            if(crc[0] == data[10] && crc[1] == data[11])
            {
                color = CRC_OK_COLOR
            } else
            {
                color = CRC_NOK_COLOR
            }
            out[8] = "<font color=" + color + ">" + formatHex(data[10]) + " " + formatHex(data[11]) + "</font>"
            SnifferHistory[10].push(formatHex(data[10]) + " " + formatHex(data[11]))

            out[9] = formatHex(data[12]); // CI-Field
            break;

        case WmbusFrameTypes.WMBUS_FRAME_TYPE_B:
            out[3] = "B";
            SnifferHistory[10].push("N/A")
            out[9] = formatHex(data[10]); // CI-Field
            break;
    }
    SnifferHistory[3].push(out[3])
    SnifferHistory[11].push(out[9])
    out[10] = getDataPayloadByteCount(data, frameType).toString() + " Bytes"

    let blocks = splitDataBlocks(data, frameType)
    blocks.forEach((block, index) => {
        out[11 + index][0] =  block[0].map(formatHex).join(' ')
        let crcData, crc
        if (index == 0)
        {
            if (frameType == WmbusFrameTypes.WMBUS_FRAME_TYPE_A)
            {
                crcData = [data[12], ...block[0]]
                crc = computeCRC(crcData)
            }
            else if (frameType == WmbusFrameTypes.WMBUS_FRAME_TYPE_B)
            {
                crc = computeCRC(data.slice(0, 11).concat(block[0]))
            }
        }
        else
        {
            crc = computeCRC(block[0])
        }
        let color
        if(crc[0] == block[1][0] && crc[1] == block[1][1])
        {
            color = CRC_OK_COLOR
        } else
        {
            color = CRC_NOK_COLOR
        }
        out[11 + index][1] =  "<font color=" + color + ">" + block[1].map(formatHex).join(' ') + "</font>"
    })
    dataSet.push(out)

    updateSnifferTable()

    ExportSnifferButton.disabled = false
}

function checkFrameLength(data, frameType) {
    let lField = data[0]; // Byte 0 = L-Feld
    let requiredLength
  
    switch (frameType) {
      case WmbusFrameTypes.WMBUS_FRAME_TYPE_A:
        // Format A: L = Number of payload bytes (without CRCs)
        // Structure: 1 (L) + L + number of CRCs (2 bytes each)
        // CRCs: 1 / 16 bytes (after first Block)
        const payloadBytes = lField
        const firstBlock = ((payloadBytes - 9) % 16) - 1
        const remaining = payloadBytes - 9 - firstBlock
        const crcBlocks = Math.ceil(remaining / 16) + 1 // +1 second block
        requiredLength = 1 + payloadBytes + crcBlocks * 2
        break
  
      case WmbusFrameTypes.WMBUS_FRAME_TYPE_B:
        // Format B: L = Number of all Bytes incl. CRCs
        requiredLength = lField + 1 // +1 for the L-Feld
        break

      default:
        console.error("Unknown frame type. Use WMBUS_FRAME_TYPE_A or WMBUS_FRAME_TYPE_B.")
        return false
    }
  
    if (data.length < requiredLength) {
        if (DEBUG_SHOW_ERR_FRAME_LENGTH) console.error(`Error: Frame is to short. Expected: ${requiredLength} bytes, received: ${data.length} bytes.`)
        return false
    }
    return true
}

function getDataPayloadByteCount(data, frameType) {
    let lField = data[0]
  
    switch (frameType) {
      case WmbusFrameTypes.WMBUS_FRAME_TYPE_A: 
        // Format A: L = Number of payload bytes (without CRCs)
        // Databytes = L - (C + M + A + CI) = L - 1 - 2 - 6 - 1 = L - 10
        const payloadBytes = lField
        const dataBytes = payloadBytes - 10
        return dataBytes >= 0 ? dataBytes : 0

      case WmbusFrameTypes.WMBUS_FRAME_TYPE_B:
        // Format B: L = Number of all Bytes incl. CRCs
        // Databytes = L - (L + C + M + A + CI + CRCs)
        // = L - 1 - 1 - 2 - 6 - 1 - 2 = L - 13
        // optional: Data + CRC
        const baseDataBytes = lField - 13
        const optionalBlockBytes = lField > 128 ? lField - 129 : 0
        const totalDataBytes = baseDataBytes + optionalBlockBytes
        return totalDataBytes >= 0 ? totalDataBytes : 0
  
      default:
        console.error("Unknown frame type. Use WMBUS_FRAME_TYPE_A or WMBUS_FRAME_TYPE_B.")
        return 0
    }
}

function getDataBlockCount(data, frameType) {
    let lField = data[0]; // Byte 0 = L-Feld
  
    switch (frameType) {
      case WmbusFrameTypes.WMBUS_FRAME_TYPE_A:
        // Format A: L = Number of payload bytes (without CRCs)
        // 1: 10 bytes (L, C, M, A)
        // 2: CI + data + CRC
        // Other: each 16 Bytes + CRC
        let payloadBytes = lField
        let firstBlockLength = ((payloadBytes - 9) % 16) - 1
        let remaining = payloadBytes - 9 - firstBlockLength
        let additionalBlocks = Math.ceil(remaining / 16)
        return 1 + additionalBlocks // Block 2 + other blocks
  
      case WmbusFrameTypes.WMBUS_FRAME_TYPE_B:
        // Format B: L = Number of all Bytes incl. CRCs
        // 1: 10 bytes (L, C, M, A)
        // 2: CI + data + CRC
        // optional: Daten + CRC
        if (lField <= 128) {
          return 1 // only 2
        } else {
          return 2 // 2 + optional
        }
  
      default:
        console.error("Unknown frame type. Use WMBUS_FRAME_TYPE_A or WMBUS_FRAME_TYPE_B.")
        return 0
    }
}

function splitDataBlocks(data, frameType) {
    let lField = data[0]
    let blocks = []
  
    switch (frameType) {
        case WmbusFrameTypes.WMBUS_FRAME_TYPE_A: {
            let payloadBytes = lField;
            let totalDataBytes = payloadBytes - 10; // 10 bytes (L, C, M, A)
            let ciIndex = 12;
            let dataStart = ciIndex + 1;

            // Block 1: max. 15 bytes
            let firstBlockLength = Math.min(15, totalDataBytes);
            let block1 = data.slice(dataStart, dataStart + firstBlockLength);
            let crc1 = data.slice(dataStart + firstBlockLength, dataStart + firstBlockLength + 2);
            if (block1.length > 0) blocks.push([block1, crc1]);

            // other blocks: max. 16 bytes
            let remaining = totalDataBytes - firstBlockLength;
            let offset = dataStart + firstBlockLength + 2; // +2 CRC

            while (remaining > 0) {
                const blockLength = Math.min(16, remaining);
                const block = data.slice(offset, offset + blockLength);
                const crc = data.slice(offset + blockLength, offset + blockLength + 2);
                if (block.length > 0) blocks.push([block, crc]);
                offset += blockLength + 2;
                remaining -= blockLength;
            }

            break;
        }

        case WmbusFrameTypes.WMBUS_FRAME_TYPE_B: {
            const ciIndex = 10
            let dataStart = ciIndex + 1
            let block2Length = lField <= 128 ? lField - 12 : 115
    
            let block2 = data.slice(dataStart, dataStart + block2Length)
            let crc2 = data.slice(dataStart + block2Length, dataStart + block2Length + 2)
            if (block2.length > 0) blocks.push([block2, crc2])        
    
            if (lField > 128) {
                let optionalStart = dataStart + block2Length + 2
                let optionalLength = lField - 129
                let optionalBlock = data.slice(optionalStart, optionalStart + optionalLength)
                let optionalCrc = data.slice(optionalStart + optionalLength, optionalStart + optionalLength + 2)
                if (optionalBlock.length > 0) blocks.push([optionalBlock, optionalCrc])
            }
  
        break
      }
  
      default:
        console.error("Unknown frame type. Use WMBUS_FRAME_TYPE_A or WMBUS_FRAME_TYPE_B.")
        return []
    }
  
    return blocks
}

function formatHex(decimal) {
    return "0x" + decimal.toString(16).padStart(2, "0").toUpperCase()
}

function formatManufaktur(mField) {
    value = (mField[1]<<8) + mField[0]
    let letter1 = ((value >>10) & 0b11111) + 64
    let letter2 = ((value >>5) & 0b11111) + 64
    let letter3 = (value & 0b11111) + 64
    return String.fromCharCode(letter1, letter2, letter3)
}

function computeCRC(data) {
    const polynomial = 0x13D65
    let crc = 0x0000

    for (let byte of data) {
        crc ^= (byte << 8)

        for (let i = 0; i < 8; i++) {
            if (crc & 0x8000) {
                crc = ((crc << 1) ^ polynomial) & 0xFFFF
            } else {
                crc = (crc << 1) & 0xFFFF
            }
        }
    }

    // Final CRC is complemented
    crc ^= 0xFFFF

    // Split into two bytes
    const highByte = (crc >> 8) & 0xFF
    const lowByte = crc & 0xFF

    return [highByte, lowByte]
}
