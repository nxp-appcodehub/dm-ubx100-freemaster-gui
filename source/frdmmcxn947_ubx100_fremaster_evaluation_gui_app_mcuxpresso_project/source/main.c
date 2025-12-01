/*
 *  Copyright 2025 NXP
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
 * main.c
 *
 * v2.0.0
 *
 * Application entry point.
 */

/*******************************************************************************
 *                                Includes
 ******************************************************************************/
/* MCUXpresso configurator */
#include "pin_mux.h"
#include "board.h"
#include "peripherals.h"

/* SDK */
#include "freemaster.h"

/* Application */
#include "ubx100_freemaster_evaluation_gui_app.h"

/*******************************************************************************
 *                               Definitions
 ******************************************************************************/

/*******************************************************************************
 *                               Data types
 ******************************************************************************/

/* Application states */
enum States
{
	STATE_ERROR,
	STATE_IDLE,
	STATE_SEND_COMMAND,
	STATE_SENDING,
	STATE_RECEIVE_COMMAND,
	STATE_RECEIVING,
	STATE_RX_DONE,
	STATE_SET_Mode,
	STATE_ABORT_RX,
	STATE_RSSI_TX_START,
	STATE_RSSI_TX,
	STATE_RSSI_RX_INIT,
	STATE_RSSI_RX,
	STATE_RSSI_RX_DONE,
	STATE_RSSI_RX_TIMEOUT,
	STATE_RSSI_RECEIVE_COMMAND,
	STATE_RESET_HARD_PHYSICAL,
	STATE_CONT_PRND_TX_COMMAND,
	STATE_CONT_PRND_TX,
	STATE_CW_COMMAND,
	STATE_CW,
	STATE_CONT_PRND_WAVE_COMMAND,
	STATE_CONT_PRND_WAVE
};

/*******************************************************************************
 *                             Global variables
 ******************************************************************************/

unsigned short const SoftwareVersion       = 2;
unsigned short const Identifier            = 0xd3f8;

enum States           State                = STATE_IDLE;
int32_t               Framecount           = 10u;
uint32_t              CorrectFrames        = 0;
uint32_t              IncorrectFrames      = 0;
uint32_t              TxPeriod             = 400u;

/* TSA table for FreeMaster */
FMSTR_TSA_TABLE_BEGIN(tsa_table)

FMSTR_TSA_RW_VAR(State, FMSTR_TSA_UINT8)
FMSTR_TSA_RW_VAR(Mode, FMSTR_TSA_UINT8)
FMSTR_TSA_RW_VAR(TxData, FMSTR_TSA_UINT8)
FMSTR_TSA_RW_VAR(Framecount, FMSTR_TSA_SINT32)
FMSTR_TSA_RW_VAR(CorrectFrames, FMSTR_TSA_UINT32)
FMSTR_TSA_RW_VAR(IncorrectFrames, FMSTR_TSA_UINT32)
FMSTR_TSA_RW_VAR(TxPeriod, FMSTR_TSA_UINT32)
FMSTR_TSA_RW_VAR(TxFrequency, FMSTR_TSA_UINT32)
FMSTR_TSA_RW_VAR(RxFrequency, FMSTR_TSA_UINT32)
FMSTR_TSA_RW_VAR(Power, FMSTR_TSA_UINT8)
FMSTR_TSA_RO_VAR(TxPayloadLength, FMSTR_TSA_UINT8)
FMSTR_TSA_RO_VAR(RxRSSI, FMSTR_TSA_SINT32)
FMSTR_TSA_RO_VAR(RxPayloadLength, FMSTR_TSA_UINT8)
FMSTR_TSA_RO_VAR(RxData, FMSTR_TSA_SINT32)
FMSTR_TSA_RO_VAR(RxFrameType, FMSTR_TSA_UINT32)

FMSTR_TSA_RO_VAR(SoftwareVersion, FMSTR_TSA_UINT16)
FMSTR_TSA_RO_VAR(Identifier, FMSTR_TSA_UINT16)

FMSTR_TSA_TABLE_END()

FMSTR_TSA_TABLE_LIST_BEGIN()
FMSTR_TSA_TABLE(tsa_table)
FMSTR_TSA_TABLE_LIST_END()

volatile uint8_t  TxFlag = 1u;
int32_t  LastCountRssi = -1;
volatile uint32_t SystickCnt = 0u;
uint32_t RxTimerCnt = 0u;
volatile bool     EnableRxTimer = false;

/*******************************************************************************
 *                        Static function prototypes
 ******************************************************************************/
static void statemachineHandle(void);

/*******************************************************************************
 *                                  Code
 ******************************************************************************/
/*******************************************************************************
 * Function: main
 * Brief:    Application entry point
 ******************************************************************************/
int main(void)
{
	/* Board initialization */
	BOARD_InitBootPins();
	BOARD_InitBootClocks();
	BOARD_InitBootPeripherals();

	/* UBX100 initialization (HRML) */
	InitRadio();

	while(1)
	{
		FMSTR_Poll(); // Update FreeMASTER variables
		statemachineHandle(); // Handle application state
	}
}

/*******************************************************************************
 *                      Static functions definitions
 ******************************************************************************/
/*******************************************************************************
 * Function: statemachineHandle
 * Brief:    Used to handle the different operation states
 ******************************************************************************/
static void statemachineHandle(void)
{
	switch(State)
	{
		case STATE_ERROR:
			// Error State: Handle errors from state machine
			break;

		case STATE_IDLE:
			// Idle State: No radio actions performed
			break;

		case STATE_SEND_COMMAND:
			// Trigger Transmission with current settings
			if(SendCommandHandle())
			{
				State = STATE_SENDING;
			}
			else
			{
				State = STATE_ERROR;
			}
			break;

		case STATE_SENDING:
			// Wait for transmission to finish
			if(ContinueFlag)
			{
				ContinueFlag = false;
				State        = STATE_IDLE;
			}
			break;

		case STATE_RECEIVE_COMMAND:
			// Trigger Reception with current settings
			if(ReceiveHandle())
			{
				State = STATE_RECEIVING;
			}
			else
			{
				State = STATE_ERROR;
			}
			break;

		case STATE_RECEIVING:
			// Check if frame was received
			if (ContinueFlag)
			{
				if (ReceivingHandle())
				{
					State = STATE_RX_DONE;
				}
				else
				{
					State = STATE_ERROR;
				}
				ContinueFlag = false;
			}
			break;

		case STATE_RX_DONE:
			// Hold after frame was received
			break;

		case STATE_SET_Mode:
			// State Set Mode (PHY settings for UBX100)
			if (SetModeHandle())
			{
				State = STATE_IDLE;
			}
			else
			{
				State = STATE_ERROR;
			}
			break;

		case STATE_ABORT_RX:
			// Abort all current Transmission/Reception actions
			if(AbortRxHandle())
			{
				State = STATE_IDLE;
			}
			else
			{
				State = STATE_ERROR;
			}
			break;

		case STATE_RSSI_TX_START:
			// Initialization of continuous transmission
			SystickCnt                   = 0;
			TxFlag                       = 0;
			TxTestframe[COUNTERPOSITION] = 0u;

			if(!RssiTxStartHandle())
			{
				State = STATE_ERROR;
				break;
			}

			TxTestframe[COUNTERPOSITION] = TxTestframe[COUNTERPOSITION] + 1;
			if(Framecount > 0)
				Framecount--;
			State = STATE_RSSI_TX;
			break;

		case STATE_RSSI_TX:
			// Start cyclic transmission of N frames with incrementing counter
			if(ContinueFlag && TxFlag)
			{
				TxFlag = 0;
				ContinueFlag = false;

				if(Framecount == 0)
				{
					State = STATE_IDLE;
					break;
				}
				if(Framecount > 0)
				{
					Framecount--;
				}

				if(!RssiTxHandle())
				{
					State = STATE_ERROR;
					break;
				}

				TxTestframe[COUNTERPOSITION] = TxTestframe[COUNTERPOSITION] + 1;
			}
			break;

		case STATE_RSSI_RECEIVE_COMMAND:
			// Trigger Reception with current settings

			if(RssiReceiveCommandHandle())
			{
				State = STATE_RSSI_RX;
			}
			else
			{
				State = STATE_ERROR;
			}
			break;

		case STATE_RSSI_RX_INIT:
			if(!RssiRxInitHandle())
			{
				State = STATE_ERROR;
				break;
			}

			// Reset all intermediate values for consant reception with rssi measurement
			EnableRxTimer   = false;
			RxTimerCnt      = 0;
			LastCountRssi   = -1;
			CorrectFrames   = 0;
			IncorrectFrames = 0;
			State           = STATE_IDLE;
			break;

		case STATE_RSSI_RX:
			// Start continuous reception of Frames
			if(RxTimerCnt < TxPeriod * Framecount * 1.2)  // Magic value 1.2: tolerance
			{
				if(ContinueFlag)
				{
					if(RssiRxHandle())
					{
						State = STATE_RSSI_RX_DONE;
					}
					ContinueFlag = false;
				}
			}
			else
			{
				IncorrectFrames += Framecount % 255 - LastCountRssi - 1;
				State = STATE_RSSI_RX_TIMEOUT;
			}
			break;

		case STATE_RSSI_RX_DONE:
			// Handle received frame and evaluate Data (for PER-Calculation in JS)
			EnableRxTimer = true;
			// If new frame arrived
			if(RxData[COUNTERPOSITION] != LastCountRssi)
			{
				IncorrectFrames += RxData[COUNTERPOSITION] - LastCountRssi - 1;  // Calc missing frames
				CorrectFrames++;
				LastCountRssi = RxData[COUNTERPOSITION];
			}

			break;

		case STATE_RSSI_RX_TIMEOUT:
			// Hold after no more frames are expected
			break;

		case STATE_RESET_HARD_PHYSICAL:
			if(ResetHardPhysicalHandle())
			{
				State  = STATE_IDLE;
			}
			else
			{
				State = STATE_ERROR;
			}
			break;

		case STATE_CONT_PRND_TX_COMMAND:
			if(ContPrndTxCommandHandle())
			{
				State = STATE_CONT_PRND_TX;
			}
			else
			{
				State = STATE_ERROR;
			}
			break;

		case STATE_CW_COMMAND:
			if(CwCommandHandle())
			{
				State = STATE_CW;
			}
			else
			{
				State = STATE_ERROR;
			}
			break;

		case STATE_CONT_PRND_WAVE_COMMAND:
			if(ContPrndWaveCommandHandle())
			{
				State = STATE_CONT_PRND_WAVE;
			}
			else
			{
				State = STATE_ERROR;
			}
			break;

		default:
			break;
	}
}

/*******************************************************************************
 *                             IRQ handlers
 ******************************************************************************/
/*******************************************************************************
 * Function: SYSTICK0_TIMER_REFERENCE_IRQHANDLER
 * Brief:    systick IRQ handler. Used for flow control of RX and TX operations
 ******************************************************************************/
void SYSTICK0_TIMER_REFERENCE_IRQHANDLER(void)
{
	SystickCnt++;
	if(EnableRxTimer)
	{
		RxTimerCnt++;
	}
	if(SystickCnt > TxPeriod)
	{
		TxFlag     = 1;
		SystickCnt = 0;
	}

/* Add for ARM errata 838869, affects Cortex-M4, Cortex-M4F
   Store immediate overlapping exception return operation might vector to incorrect interrupt. */
#if defined __CORTEX_M && (__CORTEX_M == 4U)
	__DSB();
#endif
}

/*******************************************************************************
 *                                   EOF
 ******************************************************************************/

