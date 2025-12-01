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
 * ubx100_freemaster_evaluation_gui_app.h
 *
 * v2.0.0
 *
 * This file contains the logic for the UBX100 FreeMaster app.
 */

#ifndef __UBX100_FREEMASTER_EVALUATION_GUI_APP_H
#define __UBX100_FREEMASTER_EVALUATION_GUI_APP_H

/*******************************************************************************
 *                                Includes
 ******************************************************************************/
/* Standard libraries */
#include <stdint.h>
#include <stdbool.h>

/* SDK */
#include "freemaster_gen32le.h"

/* Radio modem driver header files */
#include "phscaRadioModemWmbus.h"

/*******************************************************************************
 *                               Definitions
 ******************************************************************************/
#define TX_BUFFER_SIZE                         1000u
#define RX_BUFFER_SIZE                         1000u
#define COUNTERPOSITION                        41u

/*******************************************************************************
 *                               Data types
 ******************************************************************************/
typedef enum ubx100_phy
{
	UBX100_PHY_WMBUS_MODE_METER_S,
	UBX100_PHY_WMBUS_MODE_METER_T,
	UBX100_PHY_WMBUS_MODE_METER_C,
	UBX100_PHY_WMBUS_MODE_OTHER_S,
	UBX100_PHY_WMBUS_MODE_OTHER_T,
	UBX100_PHY_WMBUS_MODE_OTHER_C,
	UBX100_PHY_WISUN_MODE_1A,
	UBX100_PHY_WISUN_MODE_1B,
	UBX100_PHY_WISUN_MODE_2A,
	UBX100_PHY_WISUN_MODE_2B,
	UBX100_PHY_WISUN_MODE_3,
	UBX100_PHY_WISUN_MODE_4A,
	UBX100_PHY_WISUN_MODE_4B,
	UBX100_PHY_WISUN_MODE_1B_SHAPED,
	UBX100_PHY_WISUN_MODE_2B_SHAPED,
	UBX100_PHY_WISUN_MODE_3_SHAPED,
	UBX100_PHY_WISUN_MODE_4B_SHAPED,
	UBX100_PHY_COUNT,
	UBX100_PHY_NONE
} ubx100_phy_t;

/*******************************************************************************
 *                            External variables
 ******************************************************************************/
extern uint8_t TxData[TX_BUFFER_SIZE];
extern uint8_t TxTestframe[TX_BUFFER_SIZE];
extern uint32_t TxPayloadLength;
extern int32_t RxRSSI;
extern uint32_t RxPayloadLength;
extern uint8_t RxData[RX_BUFFER_SIZE];
extern phscaRadioModemWmbus_FrameType_t RxFrameType;
extern ubx100_phy_t Mode;
extern uint32_t TxFrequency;
extern uint32_t RxFrequency;
extern uint8_t Power;
extern volatile bool ContinueFlag;

/*******************************************************************************
 *                             API prototypes
 ******************************************************************************/
bool InitRadio(void);
bool SendCommandHandle(void);
bool ReceiveHandle(void);
bool ReceivingHandle(void);
bool SetModeHandle(void);
bool AbortRxHandle(void);
bool RssiTxStartHandle(void);
bool RssiTxHandle(void);
bool RssiReceiveCommandHandle(void);
bool RssiRxInitHandle(void);
bool RssiRxHandle(void);
bool ResetHardPhysicalHandle(void);
bool ContPrndTxCommandHandle(void);
bool CwCommandHandle(void);
bool ContPrndWaveCommandHandle(void);

/*******************************************************************************
 *                                   EOF
 ******************************************************************************/

#endif /* __UBX100_FREEMASTER_EVALUATION_GUI_APP_H */
