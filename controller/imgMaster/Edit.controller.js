sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/model/Sorter",
	"../modules/Base",
	"../modules/DataTracking"
], function (Controller, JSONModel, Filter, FilterOperator, Sorter, Base, DataTracking) {
	"use strict";

	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.imgMaster.Edit", {
		// Tracking data change on navigate back
		dataTracking: new DataTracking(function (oController){
			return oController.getView().getModel("editDetailsModel").getProperty("/")
		
		}),
		navBack: function (){
			this.navBackWithDataChecking();
		},
		/**
		 * Called when a controller is instantiated and its View controls (if available) are already created.
		 * Can be used to modify the View before it is displayed, to bind event handlers and do other one-time initialization.
		 * @memberOf com.process.config.zprocess_cust.view.Detail
		 */
		onInit: function () {
			Base.prototype.onInit.apply(this);

			var oViewModel1 = new JSONModel();
			this.getView().setModel(oViewModel1, "filterModel");
			var editDetailsModel = new JSONModel();
			this.getView().setModel(editDetailsModel, "editDetailsModel");
		},

		onAfterRendering: function (oEvent) {
			Base.prototype.onAfterRendering.apply(this);
			this.fillCategoryCb();
			this.fillSapSystemCb();
			this.fillProcessTableCb();
			this.fillActionCb();
			this.fillConfigFreq();
			this.getEditDetail();
		},
		getEditDetail: function () {
			var editDetails = this.getOwnerComponent().getModel("rowEditDetails");
			if (editDetails && editDetails.getData().details) {
				let oEditDetail = Object.assign({}, editDetails.getData().details); // Clone, do not use the root object
				this.getView().getModel("editDetailsModel").setProperty("/", oEditDetail);
				this.dataTracking.setBeforeChangePoint(this);
				this.fillTeamConfigCb(oEditDetail.Action);
				this.fillSubProcessCb(oEditDetail.Proresp);
			}
		},
		onActionCbChange: function (oEvent) {
			let oSelectedItem = oEvent.getParameters().selectedItem;
			if (!oSelectedItem) {
				return;
			}
			let sAction = oSelectedItem.getKey();
			this.fillTeamConfigCb(sAction);
			this.getView().getModel("editDetailsModel").setProperty("/Config", "");
			this.getView().getModel("editDetailsModel").setProperty("/Teamresp", "");
			this.onInputEnter();
		},
		// onInputEnter: function () {
		// 	this.getView().getModel("editDetailsModel").setProperty("/isFormEdited", true);
		// },
		onSaveBtnPress: function () {
			var isFormValidated = this.validateFormField();
			if (!isFormValidated) {
				sap.m.MessageBox.error("Please fill all mandatory fields");
			} else {
				this.setBusy(true);
				var requestPayload = {
					"ImgPath": this.getView().getModel("editDetailsModel").getProperty("/").ImgPath || '',
					"Activity": this.getView().getModel("editDetailsModel").getProperty("/").Activity || '',
					"Mod": this.getView().byId("component").getText("text") !== '-' ? this.getView().byId("component").getText("text") : '',
					"Submodule": this.getView().byId("l1").getText("text") !== '-' ? this.getView().byId("l1").getText("text") : '',
					"Submodule2": this.getView().byId("l2").getText("text") !== '-' ? this.getView().byId("l2").getText("text") : '',
					"Submodule3": this.getView().byId("l3").getText("text") !== '-' ? this.getView().byId("l3").getText("text") : '',
					"Submodule4": this.getView().byId("l4").getText("text") !== '-' ? this.getView().byId("l4").getText("text") : '',
					"Submodule5": this.getView().byId("l5").getText("text") !== '-' ? this.getView().byId("l5").getText("text") : '',
					"Category": this.getView().byId("Category").getValue(),
					"Sapsystem": this.getView().byId("Sapsystem").getValue(),
					"Proresp": this.getView().byId("Proresp").getValue(),
					"Subprocess": this.getView().byId("SubProcess").getValue(),
					"ConfigFreq": this.getView().byId("freqId").getValue(),
					"Action": this.getView().byId("Action").getValue(),
					"Config": this.getView().byId("Config").getValue() !== '-' ? this.getView().byId("Config").getValue() : '',
					"Rules": this.getView().byId("Rules").getValue(),
					"Teamresp": this.getView().byId("Teamresp").getValue() !== '-' ? this.getView().byId("Teamresp").getValue() : ''
				};
				this.getService().updateConfig(requestPayload).then(
					jQuery.proxy(this._fnHandleSuccessSave, this),
					jQuery.proxy(this._fnHandleErrorSave, this)
				);

			}
		},
		onEditBack: function () {
			this.navTo("ImgMaster");
		},
		onCancelBtnPress: function () {
			this.navBack();
		},
		onProrespCbSelectionChange: function (oEvent) {
			this.fillSubProcessCb(oEvent.getParameter("selectedItem").getBindingContext("filterModel").getObject().Proresp);
			this.getView().getModel("editDetailsModel").setProperty("/Subprocess", "");
		},
		fillConfigFreq: function () {
			this.getService().getAllConfigFreq().then(
				function (aData) {
					this.getView().getModel("filterModel").setProperty("/configFreqList", aData);
				}.bind(this)
			);
		},
		fillSubProcessCb: function (sProresp) {
			var aSubProcess = this.byId("Proresp").getItemByKey(sProresp).getBindingContext("filterModel").getObject().Subprocess;
			this.getView().getModel("filterModel").setProperty("/subProcessList", aSubProcess);
		},
		fillCategoryCb: function () {
			this.getService().getAllCategory().then(
				function (aData) {
					this.getView().getModel("filterModel").setProperty("/categoryList", aData);
				}.bind(this)
			);
		},
		fillSapSystemCb: function () {
			this.getService().getAllSystem().then(
				function (aData) {
					this.getView().getModel("filterModel").setProperty("/sapsystemList", aData);
				}.bind(this)
			);
		},
		fillProcessTableCb: function () {
			this.getService().getAllProcessTable().then(
				function (aData) {

					let oProcessMap = {};
					for (let oProcessData of aData) {
						if (!oProcessMap[oProcessData.Proresp]) {
							oProcessMap[oProcessData.Proresp] = {
								Proresp: oProcessData.Proresp,
								Description: oProcessData.Description,
								Subprocess: []
							}
						}
						if (oProcessData.Subprocess) {
							oProcessMap[oProcessData.Proresp].Subprocess.push(oProcessData.Subprocess);
						}
					}
					let aDisplayData = [];
					for (let key of Object.keys(oProcessMap)) {
						aDisplayData.push(oProcessMap[key]);
					}
					this.getView().getModel("filterModel").setProperty("/prorespList", aDisplayData);
				}.bind(this)
			);
		},
		fillActionCb: function () {
			this.getService().getAllAction().then(
				function (aData) {
					this.getView().getModel("filterModel").setProperty("/ActionList", aData);
				}.bind(this)
			);
		},
		fillTeamConfigCb: function (sAction) {
			this.getService().getTeamConfig(sAction).then(
				function (aData) {
					let aConfigModeSet = aData.map(oItem => oItem.Config);
					let aTeamrespSet = aData.map(oItem => oItem.Teamresp);
					let oModel = this.getView().getModel("filterModel");
					let sConfigPath = `/configModeList`;
					let sTeamPath = `/teamrespList`;
					// let aTeam = [...new Set(oData.aTeamrespSet)].map((sTeam) => { key: sTeam.toLowerCase(), value: sTeam});

					oModel.setProperty(sConfigPath, [...new Set(aConfigModeSet)]);
					oModel.setProperty(sTeamPath, [...new Set(aTeamrespSet)]);

				}.bind(this)
			);
		},
		validateFormField: function () {
			if (!this.getView().byId("ImgPath").getValue()) {
				return false;
			} else if (!this.getView().byId("component").getText()) {
				return false;
			} else if (!this.getView().byId("l1").getText()) {
				return false;
			} else if (!this.getView().byId("l2").getText()) {
				return false;
			} else if (!this.getView().byId("l3").getText()) {
				return false;
			} else if (!this.getView().byId("l4").getText()) {
				return false;
			} else if (!this.getView().byId("l5").getText()) {
				return false;
			} else if (!this.getView().byId("Category").getValue()) {
				return false;
			} else if (!this.getView().byId("Sapsystem").getValue()) {
				return false;
			} else if (!this.getView().byId("Proresp").getValue()) {
				return false;
			} else if (!this.getView().byId("Action").getValue()) {
				return false;
			} else if (!this.getView().byId("Config").getValue()) {
				return false;
			} else if (!this.getView().byId("Teamresp").getValue()) {
				return false;
			} else {
				return true;
			}
		},
		_fnHandleSuccessSave: function (oOdata) {
			this.setBusy(false);
			sap.m.MessageBox.show("Record Updated Successfully!", {
				icon: sap.m.MessageBox.Icon.SUCCESS,
				title: "Success"
			});
			setTimeout(function () {
				this.onEditBack();
			}.bind(this), 1000);
		},
		_fnHandleErrorSave: function (error) {
			this.setBusy(false);
			var message = "Error in Save Operation";
			sap.m.MessageBox.show(message, {
				icon: sap.m.MessageBox.Icon.ERROR,
				title: "Error"
			});
		}
	});

});