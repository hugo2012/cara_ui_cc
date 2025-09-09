sap.ui.define([
	"sap/ui/core/UIComponent",
	"sap/ui/Device",
	"./controls/sheetjs/xlsx"
], function (UIComponent, Device) {
	"use strict";

	const _sDefaultAction = "view";

	return UIComponent.extend("com.bosch.rbf0.cara.configcatalogue.Component", {

		metadata: {
			manifest: "json"
		},

		/**
		 * The component is initialized by UI5 automatically during the startup of the app and calls the init method once.
		 * @public
		 * @override
		 */
		init: function () {
			// call the base component's init function
			UIComponent.prototype.init.apply(this, arguments);

			// enable routing
			this.getRouter().initialize();
			
			this.setModel(new sap.ui.model.json.JSONModel({}), "globalDisplayModel");
			
			let mSubTitleMap = {
				"Home-view" : "Home",
				"QuestionRepo-view": "Maintain Question Repository"
			}
			
			
			let that = this;
			this.getRouter().attachBeforeRouteMatched(function (oEvent){
				sap.ui.core.BusyIndicator.show(0);	
				let sRouteName = oEvent.getParameter("name");
				let sSubTitle = mSubTitleMap[sRouteName];
				if (sSubTitle){
					that.getModel("globalDisplayModel").setProperty("/subHeadingText", sSubTitle);
				}
			})
			that.getModel("globalDisplayModel").setProperty("/homeVis", false);
			
			
		}

	});
});