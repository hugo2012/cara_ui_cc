sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/model/Sorter"
], function (Controller, JSONModel, Filter, FilterOperator, Sorter) {
	"use strict";

	let sRootContextPath = null;
	return {
		init: function (oView, oEditInitData) {
			this.oView = oView;
			this.oView.setModel(new JSONModel(), "filterModel");
			if (oEditInitData) {
				this.oView.setModel(new JSONModel(), "editDetailsModel");
			}
			this.oView.setModel(new JSONModel(oEditInitData), "editDetailsModel");
			// this.getData();

			// Init some specific controls (config, team combobox)
			let oConfigComboBox = this.oView.byId("configComboBox");
			let oTeamComboBox = this.oView.byId("teamComboBox");
			let sContextPath = oEditInitData.rootContextPath;

			sRootContextPath = sContextPath;

			if (oEditInitData.Action) {
				this.oView.byId("Action").fireSelectionChange({
					selectedItem: this.oView.byId("Action").getItemByKey(oEditInitData.Action),
					keepValue: true
				});
			}
			if (oEditInitData.Proresp) {
				this.oView.byId("Proresp").fireSelectionChange({
					selectedItem: this.oView.byId("Proresp").getItemByKey(oEditInitData.Proresp),
					keepValue: true
				});
			}
			// Bind combobox data from detailModel
			// oConfigComboBox.bindItems({
			// 	path: `detailModel>${sRootContextPath}/configModeList`,
			// 	template: new sap.ui.core.ListItem({
			// 		key: "{detailModel>}",
			// 		text: "{detailModel>}"
			// 	})
			// });

			// oTeamComboBox.bindItems({
			// 	path: `detailModel>${sRootContextPath}/teamrespList`,
			// 	template: new sap.ui.core.ListItem({
			// 		key: "{detailModel>}",
			// 		text: "{detailModel>}"
			// 	})
			// });
		},
		onActionColumnChange: function (oEvent) {
			let oSelectedItem = oEvent.getParameters().selectedItem;
			let sKey = oSelectedItem.getKey();
			let sBindingPath = sRootContextPath;
			this.oView.getController().fillTeamConfigSet(sKey, this.oView.getModel("detailModel"), "");
			if (!oEvent.getParameter("keepValue")) {
				this.oView.getModel("editDetailsModel").setProperty("/Config", "");
				this.oView.getModel("editDetailsModel").setProperty("/Teamresp", "");
			}
		},
		onProrespCbSelectionChange: function (oEvent) {
			var oSelectedItem = oEvent.getParameter("selectedItem");
			var aSubProcess = oSelectedItem.getBindingContext("comboBoxModel").getObject().Subprocess;
			this.getView().getModel("detailModel").setProperty("/subProcessList", aSubProcess);
			if (!oEvent.getParameter("keepValue")) {
				this.getView().getModel("editDetailsModel").setProperty("/Subprocess", "");
			}
		},

		validateFormField: function () {
			if (!this.oView.byId("Category").getValue()) {
				return false;
			} else if (!this.oView.byId("Sapsystem").getValue()) {
				return false;
			} else if (!this.oView.byId("Proresp").getValue()) {
				return false;
			} else if (!this.oView.byId("Action").getValue()) {
				return false;
			} else if (!this.oView.byId("configComboBox").getValue()) {
				return false;
			} else if (!this.oView.byId("teamComboBox").getValue()) {
				return false;
			} else {
				return true;
			}
		},
		onInputEnter: function () {
			this.oView.getModel("editDetailsModel").setProperty("/isFormEdited", true);
		}
	};

});