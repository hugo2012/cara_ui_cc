sap.ui.define([
	"sap/base/util/UriParameters",
	"sap/ui/Device",
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/m/Popover",
	"sap/m/Button",
	"sap/m/library",
	"sap/ui/core/dnd/DragInfo",
	"sap/f/dnd/GridDropInfo",
	"sap/ui/core/library",
	"sap/m/MessageToast",
	"../modules/Base",
	"sap/ui/core/Core",
	"sap/ui/table/RowAction",
	"sap/ui/table/RowActionItem",
	"sap/ui/table/RowSettings",
], function (UriParameters, Device, Controller, JSONModel, Popover, Button, library, DragInfo, GridDropInfo, coreLibrary, MessageToast,
	Base,oCore, RowAction, RowActionItem, RowSettings) {
	"use strict";

	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.questionRes.Selection", {

		onInit: function () {
			Base.prototype.onInit.apply(this);
			let aProgram = [
				"Automotive Aftermarket (AA)",
				"Building Security (BT)",
				"Central Finance (CFIN)",
				"OE Processes (BBM)",
				"Power Tools (PT)",
				"Thermo Technologies (TT)"
			]
			
			let aWave = [
				"BM - Wave 24 EU - 2nd Pilot - RBCB - 70_6998",
				"BBM - Wave 25 EU - Wave 1 - CZ, HU - 70_6395"
			]
			
			let aPlantData = [
				{
					code: "Plant 1",
					plantName: "Hatvan",
					created: true
				},
					{
					code: "Plant 2",
					plantName: "Ha Noi",
					created: true
				},
						{
					code: "Plant 3",
					plantName: "Bangalore",
					created: true
				}
			]
			
			this.getView().setModel(new JSONModel({
				waveData: aWave,
				programData: aProgram,
				aPlantData: aPlantData
			}), "questionModel");
			
			// sap.ui/core.Core.attachThemeChanged(function () {
			// 	this.getParameterMetadata(function (oParameterMetadata) {
			// 		var oData = this.createDataStructure(oParameterMetadata);
			// 		oModel.setData(oData);
			// 	}.bind(this));
			// }, this);
			
			var oComboBoxModel = new JSONModel({
			
				"items": [
					{
						"key": "1",
						"text": "Morning Horizon"
					},
					{
						"key": "2",
						"text": "Evening Horizon"
					},
					{
						"key": "3",
						"text": "Horizon High Contrast Black"
					},
					{
						"key": "4",
						"text": "Horizon High Contrast White"
					},
					{
						"key": "5",
						"text": "Quartz Light"
					},
					{
						"key": "6",
						"text": "Quartz Dark"
					},
					{
						"key": "7",
						"text": "Quartz High Contrast Black"
					},
					{
						"key": "8",
						"text": "Quartz High Contrast White"
					},
					{
						"key": "9",
						"text": "Belize"
					},
					{
						"key": "10",
						"text": "Belize Deep"
					},
					{
						"key": "11",
						"text": "Belize High Contrast Black"
					},
					{
						"key": "12",
						"text": "Belize High Contrast White"
					},
					{
						"key": "13",
						"text": "Blue Crystal"
					},
					{
						"key": "14",
						"text": "High Contrast Black"
					}
				]
			});

			//Contains the Data for the ComboBox
		
			// oComboBoxModel.setData(mData);
			this.getView().setModel(oComboBoxModel, "cbModel");

			var fnPress = this.handleActionPress.bind(this);

			this.modes = [
				{
					key: "Navigation",
					text: "Navigation",
					handler: function() {
						var oTemplate = new RowAction({items: [
							new RowActionItem({
								type: "Navigation",
								press: fnPress,
								visible: "{Available}"
							})
						]});
						return [1, oTemplate];
					}
				}
			];

			this.getView().setModel(new JSONModel({items: this.modes}), "modes");
			this.switchState("Navigation");
		},
		
		handleLinkPress: function (){
			this.navTo("QuestionRes", "view");
		},
		
		onThemeChange: function (oEvent) {
			var value = oEvent.getParameter("selectedItem").getText();
			// this.onAction();
			switch (value) {
				case "Morning Horizon":
					oCore.applyTheme("sap_horizon");
					this.byId("title").setText("Details for ''Morning Horizon''");
					break;
				case "Evening Horizon":
					oCore.applyTheme("sap_horizon_dark");
					this.byId("title").setText("Details for ''Evening Horizon''");
					break;
				case "Horizon High Contrast Black":
					oCore.applyTheme("sap_horizon_hcb");
					this.byId("title").setText("Details for ''Horizon High Contrast Black''");
					break;
				case "Horizon High Contrast White":
					oCore.applyTheme("sap_horizon_hcw");
					this.byId("title").setText("Details for ''Horizon High Contrast White''");
					break;
				case "Quartz Light":
					oCore.applyTheme("sap_fiori_3");
					this.byId("title").setText("Details for ''Quartz Light''");
					break;
				case "Quartz Dark":
					oCore.applyTheme("sap_fiori_3_dark");
					this.byId("title").setText("Details for ''Quartz Dark''");
					break;
				case "Quartz High Contrast Black":
					oCore.applyTheme("sap_fiori_3_hcb");
					this.byId("title").setText("Details for ''Quartz High Contrast Black''");
					break;
				case "Quartz High Contrast White":
					oCore.applyTheme("sap_fiori_3_hcw");
					this.byId("title").setText("Details for ''Quartz High Contrast White''");
					break;
				case "Belize":
					oCore.applyTheme("sap_belize");
					this.byId("title").setText("Details for ''Belize''");
					break;
				case "Belize Deep":
					oCore.applyTheme("sap_belize_plus");
					this.byId("title").setText("Details for ''Belize Deep''");
					break;
				case "Belize High Contrast Black":
					oCore.applyTheme("sap_belize_hcb");
					this.byId("title").setText("Details for ''Belize High Contrast Black''");
					break;
				case "Belize High Contrast White":
					oCore.applyTheme("sap_belize_hcw");
					this.byId("title").setText("Details for ''Belize High Contrast White''");
					break;
				case "Blue Crystal":
					oCore.applyTheme("sap_bluecrystal");
					this.byId("title").setText("Details for ''Blue Crystal''");
					break;
				case "High Contrast Black":
					oCore.applyTheme("sap_hcb");
					this.byId("title").setText("Details for ''High Contrast Black''");
					break;
			}
		},

		onAfterRendering: function () {
			Base.prototype.onAfterRendering.apply(this);
			this._fillTable();
			if (this.byId("idCelDetTable").getSelectedIndices().length > 0){
				let iIndex = this.byId("idCelDetTable").getSelectedIndices()[0];
				this.byId("idCelDetTable").removeSelectionInterval(iIndex, iIndex); 
			}
		},
		_fillTable: function (){
			this.getService().getAllQueResSel().then(
				function (aData) {
					this._buildSelectionTable(aData);
				}.bind(this),
				function (oError) {
					console.log("Error getting Question Response data");
				}.bind(this)
			);
		},
		_buildSelectionTable: function(aData){
			let aTableData = [],
				mTableData,
				ele;
			for(var i = 0; i < aData.length; i++){
			   ele = aData[i];
	 		   mTableData = {
	 		      Wave: ele.Projid,
	 		      LegEnt: ele.Legal,
	 		      CCod: ele.Cocode,
	 		      Plant: ele.Plant,
	 		      ProcTab: ele.Bmsprocess ? ele.Bmsprocess.split("_")[0] + " - " + ele.Bmsprocess.split("_")[1] : "",
				  Processtable: ele.Bmsprocess,
				  Bms: ele.Bms
			   };
			   aTableData.push(mTableData);
			}
			this.getView().getModel("questionModel").setProperty("/qResList", aTableData);
		},
		onBehaviourModeChange: function(oEvent) {
			this.switchState(oEvent.getParameter("selectedItem").getKey());
		},
		onSelectionChange: function (oEvent){
			if (oEvent.getSource().getSelectedIndices().length > 0 ){
				let oData = oEvent.getParameter("rowContext").getObject();                       
				this.navTo("QuestionRes", "view", {
					Projid: oData.Wave,
					Cocode: oData.CCod,
					Plant: oData.Plant,
					Legal: oData.LegEnt,
					Processtable: oData.Processtable,
					Bms: oData.Bms
				});
			}
		},
		switchState: function(sKey) {
			var oTable = this.byId("idCelDetTable");
			var iCount = 0;
			var oTemplate = oTable.getRowActionTemplate();
			if (oTemplate) {
				oTemplate.destroy();
				oTemplate = null;
			}

			for (var i = 0; i < this.modes.length; i++) {
				if (sKey == this.modes[i].key) {
					var aRes = this.modes[i].handler();
					iCount = aRes[0];
					oTemplate = aRes[1];
					break;
				}
			}

			oTable.setRowActionTemplate(oTemplate);
			oTable.setRowActionCount(iCount);
		},

		handleActionPress: function(oEvent) {
			var oTable = this.byId("idCelDetTable");
			let iIndex = oEvent.getSource().getParent().getParent().getIndex();
			oTable.setSelectedIndex(iIndex);                       
		}
	});
});