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
 * ubx100_freemaster_evaluation_gui_app.c
 *
 * v2.0.0
 *
 * This file contains the logic for the UBX100 FreeMaster app.
 */

/*******************************************************************************
 *                                Includes
 ******************************************************************************/
/* Application */
#include "ubx100_freemaster_evaluation_gui_app.h"

/* Standard libraries */
#include <string.h>
#include <stdio.h>

/* SDK */
#include "freemaster.h"

/* Radio modem driver header files */
#include "phscaTimer.h"
#include "phscaRadioModemCommon.h"
#include "phscaRadioModemTest.h"
#include "phscaRadioModemUtils.h"
#include "phscaRadioModemWmbus.h"
#include "phscaRadioModemWisun.h"
#include "phscaRadioModemNotification.h"

/*******************************************************************************
 *                               Definitions
 ******************************************************************************/
/* wM-Bus and Wi-SUN PHY counts */
#define UBX100_TY_PHY_WMBUS_COUNT (uint8_t)(PHSCA_RADIOMODEM_WMBUS_MODE_COUNT)
#define UBX100_TY_PHY_WISUN_COUNT (uint8_t)(UBX100_TY_PHY_COUNT - UBX100_TY_PHY_WMBUS_COUNT)

/* Transmit frequency in Hz for wM-Bus protocol */
#define PHSCA_APPMAIN_WMBUS_TXFREQUENCY_MODE_S      868300000u
#define PHSCA_APPMAIN_WMBUS_TXFREQUENCY_MODE_T      868950000u
#define PHSCA_APPMAIN_WMBUS_TXFREQUENCY_MODE_C      868950000u

/* Receive frequency in Hz for wM-Bus protocol */
#define PHSCA_APPMAIN_WMBUS_RXFREQUENCY_MODE_S      PHSCA_APPMAIN_WMBUS_TXFREQUENCY_MODE_S
#define PHSCA_APPMAIN_WMBUS_RXFREQUENCY_MODE_T      PHSCA_APPMAIN_WMBUS_TXFREQUENCY_MODE_T
#define PHSCA_APPMAIN_WMBUS_RXFREQUENCY_MODE_C      PHSCA_APPMAIN_WMBUS_TXFREQUENCY_MODE_C

/* Transmit frequency in Hz for Wi-SUN protocol */
#define PHSCA_APPMAIN_WMBUS_TXFREQUENCY_MODE_S      868300000u
#define PHSCA_APPMAIN_WMBUS_TXFREQUENCY_MODE_T      868950000u
#define PHSCA_APPMAIN_WMBUS_TXFREQUENCY_MODE_C      868950000u

/* Receive frequency in Hz for Wi-SUN protocol */
#define PHSCA_APPMAIN_WMBUS_RXFREQUENCY_MODE_S      PHSCA_APPMAIN_WMBUS_TXFREQUENCY_MODE_S
#define PHSCA_APPMAIN_WMBUS_RXFREQUENCY_MODE_T      PHSCA_APPMAIN_WMBUS_TXFREQUENCY_MODE_T
#define PHSCA_APPMAIN_WMBUS_RXFREQUENCY_MODE_C      PHSCA_APPMAIN_WMBUS_TXFREQUENCY_MODE_C

/* Delay between reset and connect to UBX100 */
#define UBX100_BOOT_DELAY (20u * 1000u)

/* Length in bytes of test frame */
#define TX_TESTFRAME_LENGTH (42U)

/*******************************************************************************
 *                               Data types
 ******************************************************************************/

/*******************************************************************************
 *                             Global variables
 ******************************************************************************/
/* FreeMaster-accessible variable definitions */
uint8_t TxData[TX_BUFFER_SIZE] = {
    0xBCu, 0x37u, 0xC8u, 0x40u, 0x45u, 0x33u, 0xa3u, 0x6Du, 0x9Au, 0x0Au, 0x7Au, 0x94u, 0xCBu, 0x9Fu,
    0x4Du, 0xB4u, 0xA8u, 0x13u, 0xBFu, 0x8Du, 0xC1u, 0xBEu, 0x48u, 0x6Eu, 0x66u, 0x36u, 0x5Eu, 0xA9u,
    0xA7u, 0x6Du, 0x94u, 0xCAu, 0x54u, 0xC2u, 0xC5u, 0xB0u, 0xFDu, 0x85u, 0x61u, 0x26u, 0xF2u, 0x52u};

uint32_t                    		TxPayloadLength = 42;
int32_t                     		RxRSSI;
uint32_t                    		RxPayloadLength;
uint8_t                     		RxData[RX_BUFFER_SIZE];
phscaRadioModemWmbus_FrameType_t 	RxFrameType		= PHSCA_RADIOMODEM_WMBUS_FRAME_TYPE_A;
ubx100_phy_t                		Mode			= UBX100_PHY_WMBUS_MODE_METER_S;
uint32_t                    		TxFrequency     = 868300000u;
uint32_t                    		RxFrequency     = 868300000u;
uint8_t								Power			= 255u;
volatile bool 						ContinueFlag 	= false;

uint8_t TxTestframe[TX_BUFFER_SIZE] = {
    0xBCu, 0x37u, 0xC8u, 0x40u, 0x45u, 0x33u, 0xa3u, 0x6Du, 0x9Au, 0x0Au, 0x7Au, 0x94u, 0xCBu, 0x9Fu,
    0x4Du, 0xB4u, 0xA8u, 0x13u, 0xBFu, 0x8Du, 0xC1u, 0xBEu, 0x48u, 0x6Eu, 0x66u, 0x36u, 0x5Eu, 0xA9u,
    0xA7u, 0x6Du, 0x94u, 0xCAu, 0x54u, 0xC2u, 0xC5u, 0xB0u, 0xFDu, 0x85u, 0x61u, 0x26u, 0xF2u, 0x00u};

/*******************************************************************************
 *                        Static function prototypes
 ******************************************************************************/
static void delay(uint32_t const us);
static void continueCallback(void);
static phscaRadioModem_Status_t setMode(void);
static void loadFrequencysForMode(void);
static phscaRadioModem_Status_t setFrequencies(void);
static phscaRadioModem_Status_t setPower(void);
static bool waitForReady(void);

/*******************************************************************************
 *                             API definitions
 ******************************************************************************/
/*******************************************************************************
 * Function: InitRadio
 * Brief:    Handle the HRML and UBX100 communication initialization.
 ******************************************************************************/
bool InitRadio(void)
{
	phscaRadioModem_Status_t status = PHSCA_RADIOMODEM_STATUS_ERROR;

	status= phscaRadioModemCommon_Init();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = phscaRadioModemUtils_Reset(PHSCA_RADIOMODEM_RESET_HARD_PHYSICAL);
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	delay(UBX100_BOOT_DELAY);
	status = phscaRadioModemCommon_Connect();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = phscaRadioModemCommon_RegisterNotificationCallback(continueCallback);
	if(PHSCA_RADIOMODEM_STATUS_SUCCESS != status)
	{
		return false;
	}

	return true;
}

/*******************************************************************************
 * Function: SendCommandHandle
 * Brief:    Handler for "Send" functionality in the "Send/Receive" panel of GUI.
 *           Used in app state machine.
 ******************************************************************************/
bool SendCommandHandle(void)
{
	phscaRadioModem_Status_t status = PHSCA_RADIOMODEM_STATUS_SUCCESS;

	if(!waitForReady())
	{
		return false;
	}

	status = setMode();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = setFrequencies();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = setPower();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = phscaRadioModemCommon_SetTxPayload(TxData, TxPayloadLength);
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = phscaRadioModemCommon_TriggerTx();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	return true;
}

/*******************************************************************************
 * Function: ReceiveHandle
 * Brief:    Handler to trigger "Receive" functionality in the "Send/Receive" and
 *           "wM-Bus Sniffer" panels of GUI. Used in app state machine.
 ******************************************************************************/
bool ReceiveHandle(void)
{
	phscaRadioModem_Status_t status = PHSCA_RADIOMODEM_STATUS_SUCCESS;

	if(!waitForReady())
	{
		return false;
	}

	status = setMode();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = setFrequencies();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = setPower();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = phscaRadioModemCommon_TriggerRx(0);
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	return true;
}

/*******************************************************************************
 * Function: ReceivingHandle
 * Brief:    Handler to process "Receive" functionality in the "Send/Receive"
 *           and "wM-Bus Sniffer" panels of GUI. Used in app state machine.
 ******************************************************************************/
bool ReceivingHandle(void)
{
	phscaRadioModem_Status_t status = PHSCA_RADIOMODEM_STATUS_SUCCESS;
	phscaRadioModemNotification_t notification = {0};
	status = phscaRadioModemCommon_GetNotification(&notification);
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	if(PHSCA_RADIOMODEM_NOTIFICATION_RXDONE == notification.type)
	{
		RxRSSI          = notification.notificationData.dataRx.rssi;
		RxPayloadLength = (uint32_t)RX_BUFFER_SIZE;
		if(notification.notificationData.dataRx.protocol == PHSCA_RADIOMODEM_PROTOCOL_WMBUS)
		{
			RxFrameType = notification.notificationData.dataRx.extendedInfo;
		}
		status          = phscaRadioModemCommon_GetRxPayload(RxData, &RxPayloadLength);
		if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
		{
			return false;
		}

	}
	return true;
}

/*******************************************************************************
 * Function: SetModeHandle
 * Brief:    Handler to process PHY settings functionality in the "Settings"
 *           panel of GUI. Used in app state machine.
 ******************************************************************************/
bool SetModeHandle(void)
{
	phscaRadioModem_Status_t status = PHSCA_RADIOMODEM_STATUS_SUCCESS;

	if(!waitForReady())
	{
		return false;
	}

	status = setMode();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	loadFrequencysForMode();

	status = setFrequencies();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = setPower();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	return true;
}

/*******************************************************************************
 * Function: AbortRxHandle
 * Brief:    Handler to abort UBX100 operation in several panels of GUI.
 *           Used in app state machine.
 ******************************************************************************/
bool AbortRxHandle(void)
{
	phscaRadioModem_Status_t status = PHSCA_RADIOMODEM_STATUS_SUCCESS;
	status = phscaRadioModemCommon_Abort();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	return true;
}

/*******************************************************************************
 * Function: RssiTxStartHandle
 * Brief:    Handler for constant transmission setup functionality in "RSSI/PER"
 *           panel of GUI. Used in app state machine.
 ******************************************************************************/
bool RssiTxStartHandle(void)
{
	phscaRadioModem_Status_t status = PHSCA_RADIOMODEM_STATUS_SUCCESS;

	if(!waitForReady())
	{
		return false;
	}

	status = setMode();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = setFrequencies();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = setPower();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = phscaRadioModemCommon_SetTxPayload(TxTestframe, TX_TESTFRAME_LENGTH);
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = phscaRadioModemCommon_TriggerTx();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	return true;
}

/*******************************************************************************
 * Function: RssiTxHandle
 * Brief:    Handler for constant transmission functionality in "RSSI/PER"
 *           panel of GUI. Used in app state machine.
 ******************************************************************************/
bool RssiTxHandle(void)
{
	phscaRadioModem_Status_t status = PHSCA_RADIOMODEM_STATUS_SUCCESS;

	if(!waitForReady())
	{
		return false;
	}

	status = phscaRadioModemCommon_SetTxPayload(TxTestframe, TX_TESTFRAME_LENGTH);
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = phscaRadioModemCommon_TriggerTx();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	return true;
}

/*******************************************************************************
 * Function: RssiRxInitHandle
 * Brief:    Handler for constant reception setup functionality in "RSSI/PER"
 *           panel of GUI. Used in app state machine.
 ******************************************************************************/
bool RssiRxInitHandle(void)
{
	phscaRadioModem_Status_t status = PHSCA_RADIOMODEM_STATUS_SUCCESS;

	if(!waitForReady())
	{
		return false;
	}

	status = setMode();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = setPower();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = setFrequencies();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	return true;
}

/*******************************************************************************
 * Function: RssiReceiveCommandHandle
 * Brief:    Handler for constant reception trigger functionality in "RSSI/PER"
 *           panel of GUI. Used in app state machine.
 ******************************************************************************/
bool RssiReceiveCommandHandle(void)
{
	phscaRadioModem_Status_t status = PHSCA_RADIOMODEM_STATUS_SUCCESS;

	if(!waitForReady())
	{
		return false;
	}

	status = phscaRadioModemCommon_TriggerRx(0);
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}
	return true;
}

/*******************************************************************************
 * Function: RssiRxHandle
 * Brief:    Handler for constant reception processing functionality in "RSSI/PER"
 *           panel of GUI. Used in app state machine.
 ******************************************************************************/
bool RssiRxHandle(void)
{
	phscaRadioModem_Status_t status = PHSCA_RADIOMODEM_STATUS_SUCCESS;
	phscaRadioModemNotification_t notification = {0};
	phscaRadioModemCommon_GetNotification(&notification);
	if(notification.type == PHSCA_RADIOMODEM_NOTIFICATION_RXDONE)
	{
		RxRSSI          = notification.notificationData.dataRx.rssi;
		RxPayloadLength = (uint32_t)RX_BUFFER_SIZE;
		status          = phscaRadioModemCommon_GetRxPayload(RxData, &RxPayloadLength);
		if(status == PHSCA_RADIOMODEM_STATUS_SUCCESS)
		{
			return true;
		}
	}
	return false;
}

/*******************************************************************************
 * Function: ResetHardPhysicalHandle
 * Brief:    Handler for UBX100 reset in state machine.
 ******************************************************************************/
bool ResetHardPhysicalHandle(void)
{
	phscaRadioModem_Status_t status = PHSCA_RADIOMODEM_STATUS_SUCCESS;
	status = phscaRadioModemUtils_Reset(PHSCA_RADIOMODEM_RESET_HARD);
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = phscaRadioModemCommon_Init();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}
	status = phscaRadioModemCommon_Connect();

	status = phscaRadioModemWmbus_SetMode(PHSCA_RADIOMODEM_WMBUS_MODE_METER_S);
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = phscaRadioModemCommon_SetTxFrequency(PHSCA_APPMAIN_WMBUS_TXFREQUENCY_MODE_S);
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = phscaRadioModemCommon_SetTxPower(Power);
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = phscaRadioModemCommon_SetRxFrequency(PHSCA_APPMAIN_WMBUS_RXFREQUENCY_MODE_S);
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	return true;
}

/*******************************************************************************
 * Function: ContPrndTxCommandHandle
 * Brief:    Handler for Continuos PN9 frame TX functionality in the "Debug"
 *           panel of GUI. Used in app state machine.
 ******************************************************************************/
bool ContPrndTxCommandHandle(void)
{
	phscaRadioModem_Status_t status = PHSCA_RADIOMODEM_STATUS_SUCCESS;

	if(!waitForReady())
	{
		return false;
	}

	status = setMode();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = setFrequencies();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = setPower();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	// Trigger Pseudo-Random transmission of data
	status = phscaRadioModemTest_TriggerContinuousPseudoRandomTx(1, 2048);
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	return true;
}

/*******************************************************************************
 * Function: CwCommandHandle
 * Brief:    Handler for Continuous wave functionality in the "Debug"
 *           panel of GUI. Used in app state machine.
 ******************************************************************************/
bool CwCommandHandle(void)
{
	phscaRadioModem_Status_t status = PHSCA_RADIOMODEM_STATUS_SUCCESS;

	if(!waitForReady())
	{
		return false;
	}

	status = setMode();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = setFrequencies();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = setPower();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	// Trigger constant wave transmission
	status = phscaRadioModemCommon_StartContinuousWave();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	return true;
}

/*******************************************************************************
 * Function: ContPrndWaveCommandHandle
 * Brief:    Handler for Continuos PN9 modulated wave functionality in the "Debug"
 *           panel of GUI. Used in app state machine.
 ******************************************************************************/
bool ContPrndWaveCommandHandle(void)
{
	phscaRadioModem_Status_t status = PHSCA_RADIOMODEM_STATUS_SUCCESS;

	if(!waitForReady())
	{
		return false;
	}

	status = setMode();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = setFrequencies();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = setPower();
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	status = phscaRadioModemTest_StartPseudoRandomModulatedData(1);
	if(status != PHSCA_RADIOMODEM_STATUS_SUCCESS)
	{
		return false;
	}

	return true;
}

/*******************************************************************************
 *                      Static functions definitions
 ******************************************************************************/

/*******************************************************************************
 * Function: delay
 * Brief:    Delay implementation for application layer.
 ******************************************************************************/
static void delay(uint32_t const us)
{
	phscaTimer_Status_t status;

	(void)phscaTimer_Start(us);

	do
	{
		status = phscaTimer_GetStatus();
	}while (PHSCA_TIMER_STATUS_IDLE != status);
}

/*******************************************************************************
 * Function: continueCallback
 * Brief:    Callback function registered for the HRML
 *           phscaRadioModemCommon_RegisterNotificationCallback API.
 ******************************************************************************/
static void continueCallback(void)
{
	ContinueFlag = true;
}

/*******************************************************************************
 * Function: setMode
 * Brief:    Sets UBX100 PHY through HRML phscaRadioModemWmbus_SetMode API.
 ******************************************************************************/
static phscaRadioModem_Status_t setMode(void)
{
	switch (Mode)
	{
		case UBX100_PHY_WMBUS_MODE_METER_S:
		case UBX100_PHY_WMBUS_MODE_METER_T:
		case UBX100_PHY_WMBUS_MODE_METER_C:
		case UBX100_PHY_WMBUS_MODE_OTHER_S:
		case UBX100_PHY_WMBUS_MODE_OTHER_T:
		case UBX100_PHY_WMBUS_MODE_OTHER_C:
			return phscaRadioModemWmbus_SetMode((phscaRadioModemWmbus_Mode_t) Mode);
			break;

		case UBX100_PHY_WISUN_MODE_1A:
		case UBX100_PHY_WISUN_MODE_1B:
		case UBX100_PHY_WISUN_MODE_2A:
		case UBX100_PHY_WISUN_MODE_2B:
		case UBX100_PHY_WISUN_MODE_3:
		case UBX100_PHY_WISUN_MODE_4A:
		case UBX100_PHY_WISUN_MODE_4B:
		case UBX100_PHY_WISUN_MODE_1B_SHAPED:
		case UBX100_PHY_WISUN_MODE_2B_SHAPED:
		case UBX100_PHY_WISUN_MODE_3_SHAPED:
		case UBX100_PHY_WISUN_MODE_4B_SHAPED:
			return phscaRadioModemWisun_SetMode((phscaRadioModemWisun_Mode_t) (Mode - UBX100_TY_PHY_WMBUS_COUNT), false);
			break;

		default:
			return PHSCA_RADIOMODEM_STATUS_INVALID_PARAMETER;
			break;
	}
}

/*******************************************************************************
 * Function: loadFrequencysForMode
 * Brief:    Sets global variables for TX and RX frequency based on selected PHY.
 ******************************************************************************/
static void loadFrequencysForMode(void)
{
	switch (Mode)
	{
		case UBX100_PHY_WMBUS_MODE_METER_S:
			TxFrequency = PHSCA_APPMAIN_WMBUS_TXFREQUENCY_MODE_S;
			RxFrequency = PHSCA_APPMAIN_WMBUS_RXFREQUENCY_MODE_S;
			break;
		case UBX100_PHY_WMBUS_MODE_METER_T:
			TxFrequency = PHSCA_APPMAIN_WMBUS_TXFREQUENCY_MODE_T;
			RxFrequency = PHSCA_APPMAIN_WMBUS_RXFREQUENCY_MODE_T;
			break;
		case UBX100_PHY_WMBUS_MODE_METER_C:
			TxFrequency = PHSCA_APPMAIN_WMBUS_TXFREQUENCY_MODE_C;
			RxFrequency = PHSCA_APPMAIN_WMBUS_RXFREQUENCY_MODE_C;
			break;
		case UBX100_PHY_WMBUS_MODE_OTHER_S:
			TxFrequency = PHSCA_APPMAIN_WMBUS_TXFREQUENCY_MODE_S;
			RxFrequency = PHSCA_APPMAIN_WMBUS_RXFREQUENCY_MODE_S;
			break;
		case UBX100_PHY_WMBUS_MODE_OTHER_T:
			TxFrequency = PHSCA_APPMAIN_WMBUS_TXFREQUENCY_MODE_T;
			RxFrequency = PHSCA_APPMAIN_WMBUS_RXFREQUENCY_MODE_T;
			break;
		case UBX100_PHY_WMBUS_MODE_OTHER_C:
			TxFrequency = PHSCA_APPMAIN_WMBUS_TXFREQUENCY_MODE_C;
			RxFrequency = PHSCA_APPMAIN_WMBUS_RXFREQUENCY_MODE_C;
			break;
		default:
			TxFrequency = 868000000U;
			RxFrequency = 868000000U;
			break;
	}
}

/*******************************************************************************
 * Function: setFrequencies
 * Brief:    Sets UBX100 TX and RX frequency through HRML
 *           phscaRadioModemCommon_SetTxFrequency and phscaRadioModemCommon_SetRxFrequency
 *           APIs.
 ******************************************************************************/
static phscaRadioModem_Status_t setFrequencies(void)
{
	phscaRadioModem_Status_t status = PHSCA_RADIOMODEM_STATUS_SUCCESS;
	status &= phscaRadioModemCommon_SetTxFrequency(TxFrequency);
	status &= phscaRadioModemCommon_SetRxFrequency(RxFrequency);
	return status;
}

/*******************************************************************************
 * Function: setPower
 * Brief:    Sets UBX100 PA power through HRML phscaRadioModemCommon_SetTxPower
 *           API.
 ******************************************************************************/
static phscaRadioModem_Status_t setPower(void)
{
	return phscaRadioModemCommon_SetTxPower(Power);
}

/*******************************************************************************
 * Function: waitForReady
 * Brief:    Pools for UBX100 notification.
 ******************************************************************************/
static bool waitForReady(void)
{
	phscaRadioModem_Status_t status_rm = PHSCA_RADIOMODEM_STATUS_ERROR;
	phscaRadioModemNotification_t notif_ptr = {0x00};

	do{
		status_rm = phscaRadioModemCommon_GetNotification(&notif_ptr);
		if(status_rm != PHSCA_RADIOMODEM_STATUS_SUCCESS)
		{
			return false;
		}
	}while(notif_ptr.type != PHSCA_RADIOMODEM_NOTIFICATION_NONE);

	ContinueFlag = false;
	return true;
}

/*******************************************************************************
 *                                   EOF
 ******************************************************************************/
