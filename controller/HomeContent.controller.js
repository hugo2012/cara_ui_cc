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
	"./modules/Base"
], function (UriParameters, Device, Controller, JSONModel, Popover, Button, library, DragInfo, GridDropInfo, coreLibrary, MessageToast,
	Base) {
	"use strict";

	// shortcut for sap.ui.core.dnd.DropLayout
	var DropLayout = coreLibrary.dnd.DropLayout;

	// shortcut for sap.ui.core.dnd.DropPosition
	var DropPosition = coreLibrary.dnd.DropPosition;

	// Keep Your changes
	"Eclipse"

	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.HomeContent", {

		onInit: function () {
			Base.prototype.onInit.apply(this);
		},

		onAfterRendering: function (oEvent) {
			Base.prototype.onAfterRendering.apply(this);
		},
		onNextSlide: function (oEvent) {
			//this.getView().byId("cvaCrslId").next();
		},
		introSlideRider: function (oEvent) {
			/*var carsl = this.getView().byId("cvaCrslId"),
				len,
				currPage,
				currSlide,
				durtn;
			if (carsl) {
				currPage = carsl.getActivePage();
				currSlide = sap.ui.getCore().byId(currPage);
				len = currSlide.getSrc().split("/").pop().split(".")[0].length;
				if("0" === currSlide.getSrc().split("/").pop().split(".")[0].substr(len - 1)){
					durtn = 5000;
				}
				else{
					durtn = 1000;
				}
				setTimeout(function () {
					carsl.next();
				}, durtn);
			}*/
		},

		onTilePress: function (oEvent) {
			var sId = oEvent.getSource().getId().split("--")[1];
			switch (sId) {
			case "processMaster":
				this.navTo("ProcessMaster", "view");
				break;
			case "projectMaster":
				this.navTo("ProjectMaster", "view");
				break;
			case "questionnaireMaster":
				this.navTo("QuestionRepo", "view");
				break;
			case "celonisUpload":
				this.navTo("CaptureScope", "view");
				break;
			case "questionResponse":
				this.navTo("QuestionRes", "selection");
				break;
			case "imgMaster":
				this.navTo("ImgMaster", "view");
				break;
			case "assignConfig":
				this.navTo("AssignConfig", "view");
				break;
			case "configGuide":
				this.navTo("ConfigGuide", "selection");
				break;
			case "freezeResponse":
				this.navTo("FreezeRes", "selection");
				break;
			case "structModel":
				this.navTo("StructModl", "selection");
				break;
			case "assignProj":
				this.navTo("AssignProj", "selection");
				break;
			default:
				this.navTo("Home", "view");
			}
		}
	});
});