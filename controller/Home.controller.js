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
		"sap/ui/core/Fragment",
	"./modules/Base",
	"sap/ui/core/Core",
	"sap/ui/core/routing/History"
], function (UriParameters, Device, Controller, JSONModel, Popover, Button, library, DragInfo, GridDropInfo, coreLibrary, MessageToast,
	Fragment, Base, oCore, History) {
	"use strict";

	// shortcut for sap.ui.core.dnd.DropLayout
	var DropLayout = coreLibrary.dnd.DropLayout;

	// shortcut for sap.ui.core.dnd.DropPosition
	var DropPosition = coreLibrary.dnd.DropPosition;

	var ButtonType = library.ButtonType,
		PlacementType = library.PlacementType;

	const _sDefaultAction = "view";
	const _sDefaultRoute = "Home";

	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.Home", {

		onInit: function () {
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
			
			// oCore.attachThemeChanged(function () {
			// 	let sColor = getComputedStyle(document.querySelector('.sapMPanelBGTranslucent')).backgroundColor;
			// 	// set css variable
			// 	document.querySelector(':root').style.setProperty('--sap-theme-ui-component-color', sColor);
			// }, this);
			// var that = this;
			// var oModel = new JSONModel(sap.ui.require.toUrl("com/bgsw/Config_accelarator/Config_accelarator/model/data.json"));
			// this.getView().setModel(oModel);

			// Build target rendered promises
			// var promiseTargetRenderedMap = {};
			// for (let [sTargetName] of Object.entries(that.getOwnerComponent().getRouter().getTargets()._mTargets)) {
			// 	promiseTargetRenderedMap[sTargetName] = this.promiseWaitForTargetRendered(sTargetName);
			// }
		},
		
		handleOnPressHome: function(){
			this.navTo("Home", "view");
		}, 
		
		onNavBack() {
			// Get current page and call controller navTo
			let oCurrentPageController = this.byId("pageContainer").getContent()[0].getController();
			oCurrentPageController.navBack.call(oCurrentPageController);
		},
		
		onThemeChange: function (sThemeName) {
			// this.onAction();
			switch (sThemeName) {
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

		onAfterRendering: function (oEvent) {
			//this._setToggleButtonTooltip(!Device.system.desktop);
		},
		
		onMenuAction: function (oEvent){
			this.onThemeSettingPress(oEvent);
		},
		
		onThemeSettingPress: function (oEvent) {
			var oButton = oEvent.getSource(),
				oView = this.getView();

			if (!this._pDialog) {
				this._pDialog = Fragment.load({
					id: oView.getId(),
					name: "com.bosch.rbf0.cara.configcatalogue.view.fragment.ThemeDialog",
					controller: this
				}).then(function (oDialog){
					oDialog.setModel(oView.getModel("cbModel"), "cbModel");
					return oDialog;
				});
			}

			this._pDialog.then(function(oDialog){
			
				oDialog.open();
			}.bind(this));

		},
		onDialogClose: function (oEvent) {
			var aContexts = oEvent.getParameter("selectedContexts");
			if (aContexts && aContexts.length) {
				this.onThemeChange(aContexts[0].getObject().text);
				MessageToast.show("You have chosen " + aContexts.map(function (oContext) { return oContext.getObject().text; }).join(", "));
			} else {
				MessageToast.show("No new item was selected.");
			}
			oEvent.getSource().getBinding("items").filter([]);
		},

		onImgPress: function (oEvent) {
			var imgNum = parseInt(oEvent.getSource().getAlt().split(" ")[4]);
			switch (imgNum) {
			case 1:
				MessageToast.show("'IMG configuration details' is pressed.");
				break;
			case 2:
				MessageToast.show("'Process details from SolMan' is pressed.");
				break;
			case 3:
				MessageToast.show("'Rollout master' is pressed.");
				break;
			case 4:
				MessageToast.show("'Assign configuration details to process' is pressed.");
				break;
			case 5:
				MessageToast.show("'Assign processes to template' is pressed.");
				break;
			default:
				MessageToast.show("Please select an item");
			}
		},
		onItemSelect: function (oEvent) {
			var oItem = oEvent.getParameter("item");
			var sKey = oItem.getKey();
			this.navTo(sKey);
		},

		handleUserNamePress: function (event) {
			var oPopover = new Popover({
				showHeader: false,
				placement: PlacementType.Bottom,
				content: [
					new Button({
						text: 'To Do List',
						type: ButtonType.Transparent,
						icon: './img/icons/usr/toDoIcon.png'
					}),
					new Button({
						text: 'Collaborate',
						type: ButtonType.Transparent,
						// icon: 'sap-icon://collaborate'
						icon: './img/icons/usr/collaborateIcon.png'
					}),
					new Button({
						text: 'Other Function',
						type: ButtonType.Transparent,
						icon: './img/icons/usr/otherFunctionsIcon.png'
					})
				]
			}).addStyleClass('sapMOTAPopover sapTntToolHeaderPopover');

			oPopover.openBy(event.getSource());
		},

		onSideNavButtonPress: function () {
			var oToolPage = this.byId("toolPage");
			var bSideExpanded = oToolPage.getSideExpanded();

			//this._setToggleButtonTooltip(bSideExpanded);

			oToolPage.setSideExpanded(!oToolPage.getSideExpanded());
		},

		/*		_setToggleButtonTooltip: function (bLarge) {
					var oToggleButton = this.byId('sideNavigationToggleButton');
					if (bLarge) {
						oToggleButton.setTooltip('Show Data Statistics Iocn and Text');
					} else {
						oToggleButton.setTooltip('Show Data Statistics Iocn only');
					}
				},*/
		handleMaximize: function (oEvent) {
			this.getView().byId("toolPage").getSideContent().setVisible(false);
			this.getView().byId("imgMinId").setVisible(true);
			this.getView().byId("imgMaxId").setVisible(false);
		},
		handleMinimize: function (oEvent) {
			this.getView().byId("toolPage").getSideContent().setVisible(true);
			this.getView().byId("imgMaxId").setVisible(true);
			this.getView().byId("imgMinId").setVisible(false);
		},
		onPressPlus: function (oEvent) {
			debugger;
			this.getView().byId("page2").addStyleClass("{zoom: 2, '-moz-transform': 'scale(2)'}");
		},
		onPressMinus: function (oEvent) {
			debugger;
		}
	});
});