sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/core/Fragment",
	"sap/m/MessageToast",
	'sap/ui/export/Spreadsheet',
	"sap/m/Dialog",
	"sap/m/Button",
	"sap/ui/table/RowAction",
	"sap/ui/table/RowActionItem",
	"sap/ui/core/Popup", //CVA:70_9189++;Popup included,
	"../modules/Base",
], function (Controller, JSONModel, Filter, FilterOperator, Fragment, MessageToast,
	Spreadsheet, Dialog, Button, RowAction, RowActionItem, Popup, Base) { //CVA:70_9189++;Popup included
	"use strict";

	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.captureScope.View", {
		onInit: function () {
			Base.prototype.onInit.apply(this);

			this.getView().setModel(new JSONModel(), "configurationReportModel");
			this.oReportTable = this.byId("reportTable");

			//Begin CVA:70_9189++
			// set explored app's demo model on this sample
			// var oImgModel = new JSONModel(sap.ui.require.toUrl("sap/ui/demo/mock/img.json"));
			// this.getView().setModel(oImgModel, "img");
			//End CVA:70_9189++
		},
	

		onAfterRendering: function () {
			Base.prototype.onAfterRendering.apply(this);
			this.fillTable();
		},

		onTableRowPress: function (oEvent) {
			var oSelectedContext = oEvent.getSource().getBindingContext("configurationReportModel").getObject();
			this.getOwnerComponent().setModel(new JSONModel({
				"selectedConfigurationContext": oSelectedContext
			}), "configurationReportModel"); // Global scope model

			this.navTo("CaptureScope", "detail", {
				projectId: oSelectedContext.Projid
			});
		},
		onSearch: function (oEvent) {
			var sSearchValue = oEvent.getParameters().newValue;
			var aFilter = [
				new sap.ui.model.Filter("Projid", sap.ui.model.FilterOperator.Contains, sSearchValue),
				new sap.ui.model.Filter("Wave", sap.ui.model.FilterOperator.Contains, sSearchValue),
				// new sap.ui.model.Filter("Startdate", sap.ui.model.FilterOperator.Contains, sSearchValue),
				// new sap.ui.model.Filter("Enddate", sap.ui.model.FilterOperator.Contains, sSearchValue),
				new sap.ui.model.Filter("Projstatus", sap.ui.model.FilterOperator.Contains, sSearchValue),
			];

			this.oReportTable.getBinding("items").filter(
				new sap.ui.model.Filter({
					filters: aFilter
				})
			);
		},
		//Begin CVA:70_9189++
		/**
		 * Event Handler for Popover
		 * * @param - Event Handler
		 * @public
		 */
		onProjLinkPress: function (oEvent) {
			var oSelectedItem = oEvent.getSource(),
				oView = this.getView(),
				oContext = oSelectedItem.getBindingContext("configurationReportModel"),
				sPath = oContext.getPath();
			// Create popover
			if (!this._pListPopover) {
				this._pListPopover = Fragment.load({
					id: oView.getId(),
					name: "com.bosch.rbf0.cara.configcatalogue.view.fragment.PlantPopover",
					controller: this
				}).then(function (oPopover) {
					oView.addDependent(oPopover);
					oPopover.bindElement({
						path: sPath,
						model: "configurationReportModel"
					});
					return oPopover;
				});
			}
			this._pListPopover.then(function (oPopover) {
				if (oPopover.isOpen()) {
					oPopover.close();
				} else {
					oPopover.openBy(oSelectedItem);
				}
			});
		},
		/**
		 * Event Handler for Popover close
		 * Called by PlantPopover Fragment
		 * * @param oEvent - Event Handler
		 * @public
		 */
		onPlantPopOverClose: function (oEvent) {
			this.byId("plantPopover").close();
			this.byId("plantPopover").destroy();
			this._pListPopover = null;
		},

		//End CVA:70_9189++
		fillTable: function () {
			this.getService().getAllRolloutProject().then(
				function (aData) {
					// this.oBusyDialog.close();

					let oProjMap = {}; // Use a representative project for records that have the same project
					aData.forEach(function (oRolloutProject) {
						let {
							Projid,
							Wave,
							Workstream,
							Legal,
							Template,
							Startdate,
							Enddate,
							Projstatus,
							Plant,
							Cocode
						} = oRolloutProject;
						if (!oProjMap[Projid]) {
							oProjMap[Projid] = oRolloutProject;
							oRolloutProject.Workstreams = [];
							oRolloutProject.Legals = [];
							oRolloutProject.Plants = [];
							oRolloutProject.Cocodes = [];
							oRolloutProject.Templates = [];
						}

						oProjMap[Projid].Workstreams.push(Workstream);
						oProjMap[Projid].Legals.push(Legal);
						oProjMap[Projid].Plants.push(Plant);
						oProjMap[Projid].Cocodes.push(Cocode);
						oProjMap[Projid].Templates.push(Template);
					});
					let aProcessedData = Object.keys(oProjMap).map((key) => oProjMap[key]);
					//Begin CVA:70_9189++
					let plantObj,
						aPlantData = [],
						plantArr = [],
						plantEle,
						popObj;
					for (var i = 0; i < aData.length; i++) {
						plantEle = aData[i];
						if (plantArr.filter(e => e.Projid === plantEle.Projid).length > 0) {
							// plant array contains the element we're looking for
							for (var j = 0; j < plantArr.length; j++) {
								if (plantArr[j].Projid === plantEle.Projid) {
									if (plantArr[j].Plants.indexOf(plantEle.Plant + " - " + plantEle.Plantdesc) > -1) {
										// plant already included	
									} else {
										plantArr[j].Plants.push(plantEle.Plant === "" ? plantEle.Cocode + " - " + plantEle.Plantdesc : plantEle.Plant + " - " +
											plantEle.Plantdesc);
										aPlantData[j].Plants.push(plantEle.Plant === "" ? {
											id: plantEle.Cocod,
											desc: plantEle.Plantdesc,
											imgUrl: "https://www.intranet.bosch.com/doku/proxyautobuscfgexchange/gfx/bosch_logo.png"
										} : {
											id: plantEle.Plant,
											desc: plantEle.Plantdesc,
											imgUrl: "https://www.intranet.bosch.com/doku/proxyautobuscfgexchange/gfx/bosch_logo.png"
										});
									}
								}
							}
						} else {
							plantObj = {
								Projid: plantEle.Projid,
								Cocode: plantEle.Cocode,
								Plants: plantEle.Plant === "" ? [plantEle.Cocode + " - " + plantEle.Plantdesc] : [plantEle.Plant + " - " + plantEle.Plantdesc]
							};
							plantArr.push(plantObj);
							popObj = {
								Plants: [{
									id: plantEle.Plant === "" ? plantEle.Cocode : plantEle.Plant,
									desc: plantEle.Plantdesc,
									imgUrl: "https://www.intranet.bosch.com/doku/proxyautobuscfgexchange/gfx/bosch_logo.png"
								}]
							};
							aPlantData.push(popObj);
						}
					}
					//aPlantData = plantArr;
					//this.getView().getModel("configurationReportModel").setProperty("/plantList", aPlantData);
					for (var k = 0; k < plantArr.length; k++) {
						for (var l = 0; l < aProcessedData.length; l++) {
							if (aProcessedData[l].Projid === plantArr[k].Projid) {
								aProcessedData[l].ProjPlantDesc = plantArr[k].Plants.join(" ; ");
								aProcessedData[l].PlantPopList = aPlantData[k].Plants;
							}
						}
					}
					//End CVA:70_9189++
					this.getView().getModel("configurationReportModel").setProperty("/rolloutProjectList", aProcessedData);
				}.bind(this),
				function (oError) {
					console.log("Error getting rollout mapping report data");
				}.bind(this)
			);
		}

	});
});