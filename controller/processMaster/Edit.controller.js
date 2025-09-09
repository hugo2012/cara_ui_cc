sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/model/Sorter",
	"../modules/Base"
], function (Controller, JSONModel, Filter, FilterOperator, Sorter, Base) {
	"use strict";

	return Base.extend("com.bosch.rbf0.cara.configcatalogue.processMaster.Edit", {
		onInit: function () {
			Base.prototype.onInit.apply(this);

			this.getView().setModel(new JSONModel(), "filterModel");
			this.getView().setModel(new JSONModel(), "editBusinessModel");
		},

		onAfterRendering: function () {
			Base.prototype.onAfterRendering.apply(this);
			this.fillEditDetail();
		},
		fillEditDetail: function () {
			var editDetails = this.getOwnerComponent().getModel("rowBusinessDetails");

			if (editDetails && editDetails.getData().details) {
				this.selectedNodeList = editDetails.getData().details.ImgPath && editDetails.getData().details.ImgPath.split(' -> ');
				this.getView().getModel("editBusinessModel").setProperty("/", editDetails.getData().details);
				this.setBeforeData(editDetails.getData().details);
			} else {
				this.onEditBack();
			}
		},
		onEditBack: function () {
			this.navTo("ProcessMaster");
		},
		onCancelBtnPress: function (editCancle) {
			var that = this;
			let bIsChanged = this.checkIfWorkingDataChanged(this.getView().getModel("editBusinessModel").getProperty("/"));
			var message = bIsChanged ? "Discard this draft?" : "Do you want to leave this page";
			sap.m.MessageBox.show(message, { //error msg box pop up//
				icon: sap.m.MessageBox.Icon.WARNING,
				title: "Warning",
				actions: [sap.m.MessageBox.Action.OK, sap.m.MessageBox.Action.CANCEL],
				onClose: function (oAction) {
					if (oAction === "OK") {
						that.onEditBack();
					}
					return true;
				}

			});
		},
		onSaveBtnPress: function () {

			this.setBusy(true);
			const dateType = sap.ui.core.format.DateFormat.getDateTimeInstance({
				pattern: "dd/MM/yyyy HH:mm:ss"
			});
			if (this.getView().byId("LastChangedAtInput").getValue()) {
				var newChangeDate = this.getView().byId("LastChangedAtInput").getValue() + " 12:00:00"
				var changeDate = dateType.parse(newChangeDate);
			}
			var requestPayload = {
				"Solmanid": this.getView().byId("SolmanidInput").getValue(),
				"Bms": this.getView().byId("BmsInput").getValue(),
				"Bmsprocess": this.getView().byId("BmsprocessInput").getValue(),
				"Processtype": this.getView().byId("ProcesstypeInput").getValue(),
				"Scenario": this.getView().byId("ScenarioInput").getValue(),
				"E2edesc": this.getView().byId("E2edescInput").getValue(),
				"Variant": this.getView().byId("VariantInput").getValue(),
				"Client": this.getView().byId("ClientInput").getValue(),
			};

			this.getService().updateBussinessProcess(requestPayload).then(
				jQuery.proxy(this._fnHandleSuccessSave, this),
				jQuery.proxy(this._fnHandleErrorSave, this)
			);

		},
		_fnHandleSuccessSave: function (oOdata) {
			this.setBusy(false);
			var that = this;
			sap.m.MessageBox.show("Record Updated Successfully!", {
				icon: sap.m.MessageBox.Icon.SUCCESS,
				title: "Success"
			});
			setTimeout(function () {
				that.onEditBack();
			}, 1000);
		},
		_fnHandleErrorSave: function (error) {
			this.setBusy(false);
			var responseError = JSON.parse(error.responseText);
			var errorMessage = responseError.error && responseError.error.message && responseError.error.message.value;
			sap.m.MessageBox.show(errorMessage, {
				icon: sap.m.MessageBox.Icon.ERROR,
				title: "Error"
			});
		}
	});

});