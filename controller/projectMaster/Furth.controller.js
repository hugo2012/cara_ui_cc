sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/model/Sorter",
	"../modules/Base",
	"../modules/DataTracking",
	"sap/base/util/deepExtend"
], function (Controller, JSONModel, Filter, FilterOperator, Sorter, Base, DataTracking,  deepExtend) {
	"use strict";

	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.projectMaster.Furth", {
		// Tracking data change on navigate back
		dataTracking: new DataTracking(function (oController){
			return oController.getView().getModel("furthRolloutModel").getProperty("/")
		}),
		navBack: function (){
			let that = this;
			if (that.dataTracking.checkIfDataIsChanged(this)){
				this.openNavConfirmDialog().then(
					(sAction)=>{
						if (sAction === sap.m.MessageBox.Action.YES){
							Base.prototype.navBack.apply(that);
						}
				})
			} else {
				Base.prototype.navBack.apply(that);
			}
		},

		onInit: function () {
			Base.prototype.onInit.apply(this);

			this.getOwnerComponent().getRouter().getRoute("ProjectMaster-furth").attachPatternMatched(this.onObjectMatched, this);
		},
		onAfterRendering: function () {
			Base.prototype.onAfterRendering.apply(this);
		},
		onObjectMatched: function (oEvent) {
			this.getView().setModel(new JSONModel(), "furthRolloutModel");

			//this.getView().getModel("furthRolloutModel").setProperty("/", aData[0]);
			var proj = this.getModel("globalDisplayModel").getProperty("/proj");
			this.prj = proj;

			var oArg = oEvent.getParameter("arguments"),
				qry = oArg["?query"],
				obj = {
					mode: qry.mode,
					Projid: proj.Projid,
					Gb: proj.GbId,
					Country: qry.country,
					Flag: "",
					Le: /*decodeURIComponent(decodeURIComponent(qry.le))*/proj.Legal,
					R3cocode: proj.R3cocode,
					Cocode: proj.Cocode,
					R3plant: proj.R3plant,
					Plant: proj.Plant,
					DistriChR3: proj.DistriChR3,
					DistriChS4: proj.DistriChS4,
					DivisionR3: proj.DivisionR3,
					DivisionS4: proj.DivisionS4,
					PurOrgR3: proj.PurOrgR3,
					PurOrgS4: proj.PurOrgS4,
					SalesorgR3: proj.SalesorgR3,
					SalesorgS4: proj.SalesorgS4,
					WarehouseR3: proj.WarehouseR3,
					WarehouseS4: proj.WarehouseS4
				};
			obj.Flag = "https://cdn.jsdelivr.net/npm/country-flag-emoji-json@2.0.0/dist/images/" + qry.country + ".svg";
			this.getView().getModel("furthRolloutModel").setProperty("/", obj);
			this.dataTracking.setBeforeChangePoint(this);
			this.setBusy(true);
			Promise.allSettled([]).finally(() => {
				this.setBusy(false);
			})

		},
		onEditBack: function () {
			this.navTo("ProjectMaster", "edit");
		},
		onCancelBtnPress: function (editCancle) {
			var that = this;
			var bIsChanged = this.checkIfWorkingDataChanged(this.getView().getModel("editRolloutModel").getProperty("/"));
			var message = bIsChanged ? "Discard this draft?" : "Do you want to leave this page";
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
		saveFurthDetails: function(oEvent){
			var oView = this.getView(),
			    oModel = oView.getModel("furthRolloutModel"),
			    prop = oModel.getProperty("/"),
			    proj = this.prj;
			this.setBusy(true);
			var furtherPayload = {
				"Projid": proj.Projid,
				"GbId": proj.GbId,
				"Legal": proj.Legal,
				"Plant": proj.Plant,
				"Vertical": proj.Vertical,
				"R3plant": proj.R3plant,
				"Plantdesc": proj.Plantdesc,
				"Cocode": proj.Cocode,
				"R3cocode": proj.R3cocode,
				"Wave": proj.Wave,
				"Workstream": proj.Workstream,
				"Country": proj.Country,
				"Shirtsize": proj.Shirtsize,
				"Template": proj.Template,
				"Srcsys": proj.Srcsys,
				"Dessys": proj.Dessys,
				"PlantType": proj.PlantType,
				"Projstatus": proj.Projstatus,
				"SalesorgR3": this.getView().byId("sOrgR3ip").getValue(),
				"SalesorgS4": this.getView().byId("sOrgS4ip").getValue(),
				"DivisionR3" : this.getView().byId("divR3ip").getValue(),
				"DivisionS4": this.getView().byId("divS4ip").getValue(),
				"DistriChR3" : this.getView().byId("distChR3ip").getValue(),
				"DistriChS4": this.getView().byId("distChS4ip").getValue(),
				"PurOrgR3" : this.getView().byId("purchOrgR3ip").getValue(),
				"PurOrgS4": this.getView().byId("purchOrgS4ip").getValue(),
				"WarehouseR3": this.getView().byId("whsR3ip").getValue(),
				"WarehouseS4": this.getView().byId("whsS4ip").getValue(),
				"Startdate": proj.Startdate,
				"Enddate": proj.Enddate
			};
			this.getService().updateRolloutProject(furtherPayload).then(
				jQuery.proxy(this._fnHandleSuccessSave, this),
				jQuery.proxy(this._fnHandleErrorSave, this)
			);		
		},
		_fnHandleSuccessSave: function (oOdata) {
			this.setBusy(false);
			sap.m.MessageBox.show("Further details Updated Successfully!", {
				icon: sap.m.MessageBox.Icon.SUCCESS,
				title: "Success"
			});
			setTimeout(function () {
				Base.prototype.navBack.apply(this);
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