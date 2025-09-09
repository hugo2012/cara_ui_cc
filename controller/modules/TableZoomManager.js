sap.ui.define([], function () {
	"use strict";

	/******************************* Only apply for sap.ui.table *************************/
	class TableZoomManager {
		constructor() {
			this._iDefaultTableHeight = null;
			this._iDefaultTextFontSize = null;
			this._fCurrentRatio = null;
		}
		setTableZoomRatio(oTable, fRatio) {
			if (!this._iDefaultTableHeight || !this._iDefaultTextFontSize) {
				this._iDefaultTableHeight = oTable.getRowHeight() || 33;
				this._iDefaultTextFontSize = parseInt($(".sapUiTableCnt").css('font-size'));
				oTable.attachRowsUpdated(function (oEvent) {
					for (let oElement of $(".sapUiTableCnt .sapMText")) {
						oElement.style.setProperty('font-size', `${parseInt(this._iDefaultTextFontSize * this._fCurrentRatio)}px`,
							"important")
					}
				}.bind(this));
			}

			this._fCurrentRatio = fRatio;
			oTable.setRowHeight(parseInt(this._fCurrentRatio * this._iDefaultTableHeight));
		}

	}

	return TableZoomManager;
});