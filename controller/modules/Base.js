sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"../../service/Service",
	"sap/m/MessageBox",
	"sap/ui/core/Fragment",
	"sap/ui/core/routing/History",
	"sap/ui/core/syncStyleClass",
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/format/DateFormat"
], function (Controller, Service, MessageBox, Fragment, History, syncStyleClass, JSONModel, DateFormat) {
	"use strict";

	const oTimeFormat = DateFormat.getTimeInstance({
		pattern: "hh:mm a" // 12-hour format with AM/PM
	});
	let _oService = Service; // Service is shared between all controllers
	let _oBase = Controller.extend("com.bosch.rbf0.cara.configcatalogue.controller.modules.Base", {
		onInit: function () {
			_oService.init(this);
		},
		
		onAfterRendering: function (oEvent){
			sap.ui.core.BusyIndicator.hide();
		},

		formatter: {
			getImgResourcePath: function (sRelativePath) {
				return sap.ui.require.toUrl(`com/bosch/rbf0/cara/configcatalogue/img/${sRelativePath}`)
			},
			localeTimeString: function (oTime){
				if (!oTime?.ms){
					return "";
				}
				// Time receive from backend is UTC+2
				// Convert to UTC+0
				let oDateTime = new Date(oTime.ms - 2*60*60*1000)
				return 	oTimeFormat.format(oDateTime);
			}
		},
		tableRowAction: {
			enableOnTable: function (oTable, fPressCallback) {
				var oTemplate = oTable.getRowActionTemplate();
				if (oTemplate) {
					oTemplate.destroy();
					oTemplate = null;
				}
	
				var oRowActionTemplate = new sap.ui.table.RowAction({
					items: [
						new sap.ui.table.RowActionItem({
							type: "Navigation",
							press: fPressCallback,
							visible: true,
							icon: "sap-icon://slim-arrow-right",
						})
					]
				}).addEventDelegate({
					onAfterRendering: function(oEvent) {
						// Apply custom styles here
						oEvent.srcControl.$().find(".sapUiTableActionIcon").addClass("sapThemeBrand-asBackgroundColor sapThemeTextInverted")
					}
				});
	
				oTable.setRowActionTemplate(oRowActionTemplate);
				oTable.setRowActionCount(1);
			},
		},
		
		getModel: function (sModelName) {
			return this.getView().getModel(sModelName);
		},


		getService: function () {
			return _oService;
		},

		// Routing
		navTo: function (sTab = "Home", sSubTab = "view" /* Prevent undefined, null being convert to string */ , oParam = {}) {
			// Encode param
			for (let [sKey, sValue] of Object.entries(oParam)) {
				oParam[sKey] = encodeURIComponent(sValue);
			}

			this.getOwnerComponent().getRouter().navTo(sTab + "-" + sSubTab, {
				"?query": oParam
			}, false /*with history*/ );
			if(sTab === "Home"){
				this.getModel("globalDisplayModel").setProperty("/homeVis", false);
			}
			else{
				this.getModel("globalDisplayModel").setProperty("/homeVis", true);
			}
		},

		navBack() {
			const oHistory = History.getInstance();
			const sPreviousHash = oHistory.getPreviousHash();

			if (sPreviousHash !== undefined) {
				window.history.go(-1);
			} else {
				this.navTo("Home", "view");
			}
		},

		navBackWithDataChecking: function (){
			let that = this;
			if (that.dataTracking.checkIfDataIsChanged(this)){
				this.openNavConfirmDialog().then(
					(sAction)=>{
						if (sAction === sap.m.MessageBox.Action.YES){
							_oBase.prototype.navBack.apply(that);
						}
				})
			} else {
				_oBase.prototype.navBack.apply(that);
			}
		},

		openNavConfirmDialog: function (){
			return new Promise((resolve) => {
				MessageBox.confirm("Do you want to exit screen ?", {
					actions: [MessageBox.Action.YES, MessageBox.Action.NO],
					emphasizedAction: MessageBox.Action.NO,
					onClose: function (sAction) {
						resolve(sAction);
					},
					dependentOn: this.getView()
				});
			});
		},

		/*
			Set root view busy
		*/
		setBusy: function (bBusy) {
			this.getView().setBusy(bBusy);
		},

		setGlobalBusy: function (bBusy) {
			this.getOwnerComponent().getModel("screenModel").setProperty("/isBusy", bBusy);
		},


		openBusyDialog: function (sText) {
			// load BusyDialog fragment asynchronously
			if (!this._pBusyDialog) {
				this._pBusyDialog = Fragment.load({
					name: "com.bosch.rbf0.cara.configcatalogue.view.fragment.BusyDialog",
					controller: this
				}).then(function (oBusyDialog) {
					this.getView().addDependent(oBusyDialog);
					syncStyleClass("sapUiSizeCompact", this.getView(), oBusyDialog);
					return oBusyDialog;
				}.bind(this));
			}

			return this._pBusyDialog.then(function(oBusyDialog) {
				oBusyDialog.setModel(new JSONModel({ text: sText}), "displayModel");
				oBusyDialog.open();
				return oBusyDialog;
			}.bind(this));
		},

		// Error message handling
		showMultileLineErrorMessageBox: function (sMainMessage, aErrorMessage) {
			if (!aErrorMessage || aErrorMessage.length === 0) {
				return;
			}

			// Build error message
			let sDetail = "";
			sDetail += "<ul>";
			for (let sMessage of aErrorMessage) {
				sDetail += `<li>${sMessage}</li>`
			}
			sDetail += "</ul>";

			MessageBox.error((sMainMessage), {
				title: "Error",
				details: sDetail
			});
		},

		showMultileLineSuccessMessageBox: function (sMainMessage, aErrorMessage) {
			if (!aErrorMessage || aErrorMessage.length === 0) {
				return;
			}

			// Build error message
			let sDetail = "";
			sDetail += "<ul>";
			for (let sMessage of aErrorMessage) {
				sDetail += `<li>${sMessage}</li>`
			}
			sDetail += "</ul>";

			MessageBox.success((sMainMessage), {
				title: "Success",
				details: sDetail
			});
		},

		htmlLinkFormatter: function (dataUrl, sFileName, sMimeType, sBase64Data){
			if (dataUrl) {
				return `<a class='link-wrap' href='${dataUrl}' download='${sFileName}'>${sFileName}</a>`;
			} else {
				return `<a class='link-wrap' href='data:${sMimeType};base64,${sBase64Data}' download='${sFileName}'>${sFileName}</a>`;
			}
		}
	});

	return _oBase;
});