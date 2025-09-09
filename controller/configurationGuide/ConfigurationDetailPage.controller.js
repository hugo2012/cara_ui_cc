sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/Fragment",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/m/MessageBox",
	"sap/m/MessageToast",
	"sap/m/library",
	"sap/ui/core/routing/History",
 	"../modules/Base",
	"../modules/DataTracking"	
], function (Controller, JSONModel, Fragment, Filter, FilterOperator, MessageBox, MessageToast, mobileLibrary, History, Base, DataTracking) {
	"use strict";
	const BUSINESS_PROCESS_URL = "/sap/opu/odata/RB4R/CARA_U_CRMT_SRV/";
	var URLHelper = mobileLibrary.URLHelper;

	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.configurationGuide.ConfigurationDetailPage", {
		// Tracking data change on navigate back
		dataTracking: new DataTracking(function (oController){
			return oController.getOwnerComponent().getModel("approvalDetailModel").getProperty("/")
		
		}),
		navBack: function (){
			this.navBackWithDataChecking();
		},
		onInit: function () {
			// Init model
			this.getView().setModel(new JSONModel({
				tableData: [] // Used in process table combobox

			}), "valueCaptureSearchModel");

			this.getOwnerComponent().getRouter().getRoute("ConfigGuide-edit").attachMatched(function (oMatchedEvent) {
				if (!this.getOwnerComponent().getModel("approvalDetailModel") || !this.getOwnerComponent().getModel("approvalDetailModel").getProperty("/")){
					Base.prototype.navBack.call(this)
					return;
				}
				let oData = this.getOwnerComponent().getModel("approvalDetailModel").getProperty("/");
				this.previousBcSetName = oData.BcsetNm;
				this.dataTracking.setBeforeChangePoint(this);
				// Get action. Check if "Plant input req" and "Plant inputs not required" => enable/disable Approve button
				if (oData.Action === "Localized Settings (Plant Input Required)" || oData.Action ==
					"Localized Settings (Plant Input Not Required)") {
					this.byId("approveBtn").setVisible(true);
					this.byId("rejectBtn").setVisible(true);
				} else {
					this.byId("approveBtn").setVisible(false);
					this.byId("rejectBtn").setVisible(false);
				}

				let oBcInput = this.byId("idBCInput");
				if (!oData.Bcset && !oData.BcsetNm) {
					this.getOwnerComponent().getModel("approvalDetailModel").setProperty("/Bcset", "No");
					oBcInput.fireChange({
						selectedItem: oBcInput.getItemByKey("No")
					})
				} else if (!oData.Bcset) {
					this.getOwnerComponent().getModel("approvalDetailModel").setProperty("/Bcset", "Yes");
					oBcInput.fireChange({
						selectedItem: oBcInput.getItemByKey("Yes")
					})
				} else {
					oBcInput.fireChange({
						selectedItem: oBcInput.getItemByKey(oData.Bcset)
					})
				}

				

			}.bind(this));
			console.log("View initialized");
			// var bcSetSelect = this.getView().byId("idBCInput");
			// bcSetSelect.attachChange(this.onBcSetChange, this);
		},
		
		onAfterRendering: function (){
			Base.prototype.onAfterRendering.apply(this);
		},

		onBcSetChange: function (oEvent) {
			console.log("BC Set changed");
			var selectedKey = oEvent.getParameter("selectedItem").getKey();
			var bcSetNameInput = this.getView().byId("idNameInput");

			if (selectedKey === "Yes") { // "Yes" is selected
				// Store the current value of BC Set Name
				// this.previousBcSetName = bcSetNameInput.getValue();
				// Clear the BC Set Name field when "Yes" is selected
				// bcSetNameInput.setValue("");
				bcSetNameInput.setVisible(true);
				bcSetNameInput.setValue(this.previousBcSetName);
			} else { // "No" is selected
				// Restore the previous value of BC Set Name when "No" is selected
				this.previousBcSetName = bcSetNameInput.getValue();
				bcSetNameInput.setVisible(false);
				bcSetNameInput.setValue("");
			}
		},
		onEditBack: function () {
			this.getOwnerComponent().getRouter().navTo("ConfiGuide-view", {});
		},
		onCancelBtnPress: function (editCancle) {
			var that = this;
			var message = "Do you want to leave this page";
			sap.m.MessageBox.show(message, { //error msg box pop up//
				icon: sap.m.MessageBox.Icon.WARNING,
				title: "Warning",
				actions: [sap.m.MessageBox.Action.OK, sap.m.MessageBox.Action.CANCEL],
				onClose: function (oAction) {
					if (oAction === "OK") {
						if (editCancle === "edit") {
							that.onEditBack();
						} else {
							that.onEditBack();
						}
					}
					return true;
				}

			});
		},
		onDisplay: function () {
			this.getView().byId("displayConfigGuide").setVisible(true);
			var oModel = new sap.ui.model.odata.ODataModel("/sap/opu/odata/RB4R/CARA_U_CRMT_SRV/", true);
			this.getView().setModel(oModel);
			this.getView().getModel().read("/zapprover_detailSet", {
				success: function (oData) {
					//this.oBusyDialog.close();
					this.getView().getModel("valueCaptureSearchModel").setProperty("/tableData", oData.results);
				}.bind(this),
				error: function (oError) {
					console.log("Error getting Workflow Table data");
					//	this.oBusyDialog.close();
				}.bind(this)
			});

		},
		onOpenTableSortFilterPopupPress: function (oEvent, sProperty) {
			oEvent.preventDefault();
			TableSortFilterPopup.openPopup(oEvent.getSource(), sProperty);
		},
		onApproval: function () {
			
		},
		onReject: function () {

		},
		saveBtnPress: function () {
			let oModel = new sap.ui.model.odata.ODataModel("/sap/opu/odata/RB4R/CARA_U_CRMT_SRV/", true);
			let oCurrentData = this.getOwnerComponent().getModel("approvalDetailModel").getProperty("/");
			let bIsChanged = this.dataTracking.checkIfDataIsChanged(this);

			let aData = this.getOwnerComponent().getModel("approvalDetailModel").getProperty("/keyValueData");
			this.byId("configGuideDetailPage").setBusy(true);
			let aPromiseUpdateRecord = aData.map((oData) => {
				// Merge displaying data with real data in BE
				// Don't merge these fields
				delete oCurrentData.keyValueData;
				delete oCurrentData.keyparam;
				delete oCurrentData.keyvalues;
				delete oCurrentData.ViewNm;
				delete oCurrentData.FieldNm;
				delete oCurrentData.Value;

				delete oData.__metadata;
				delete oCurrentData.__metadata;

				return Object.assign(oData, oCurrentData);
			}).map((oPayload) => {
				return new Promise((resolve, reject) => {
					let sPath =
						`/zapprover_detailSet(Projid='${oPayload.Projid}',Legal='${encodeURIComponent(oPayload.Legal)}',Cocode='${oPayload.Cocode}',Plant='${oPayload.Plant}',Proresp='${oPayload.Proresp}')`;
					oModel.update(sPath, oPayload, {
						success: function (oData) {
							resolve(oData);
						},
						error: function (oError) {
							reject(oError);
						}
					});
				});
			})

			Promise.all(aPromiseUpdateRecord).then(() => {
				if (!bIsChanged) {
					MessageBox.success("No changes Done but updated");
				} else {
					MessageBox.success("The changes are updated");
				}

				this.dataTracking.setBeforeChangePoint(this);
			}).catch((oError) => {
				console.log(oError);
				MessageBox.error("The changes aren't updated");
			}).finally(() => {
				this.byId("configGuideDetailPage").setBusy(false);
			})

			console.log(aPromiseUpdateRecord);
		}

	});
});