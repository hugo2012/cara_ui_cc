sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"./modules/Base"
], function (Controller, Base) {
	"use strict";
	
	const _sDefaultSubTabName = "view";
	const _sDefaultTabName = "ImgMaster";
	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.Main", {
		onInit: function () {
			Base.prototype.onInit.apply(this);
				
			var that = this;
			var oJsonModel = new sap.ui.model.json.JSONModel();
			this.getOwnerComponent().setModel(oJsonModel, "iconTabScreenModel");	
			
			this.getOwnerComponent().getRouter().getRoute("Main").attachPatternMatched(this._onObjectMatched, this);
			
			this.byId("idIconTabBarNoIcons").attachSelect(function (oEvent){
				var sKey = oEvent.getParameters().key;
				that.navTo(sKey);
			});
		},
		_onObjectMatched: function(oEvent){
			var oRouteInfo = this._getRouteInfo(oEvent);  
			this?.byId("idIconTabBarNoIcons")?.setSelectedKey(oRouteInfo.tab);
			
			
			var sTab = oRouteInfo.tab;
			var sSubTab = oRouteInfo.subTab;
			
			// Loading tab UI, lazy loading
			this.getOwnerComponent().getRouter().getTargets().display(`${sTab}-${sSubTab}`);
		},
		
		_getRouteInfo: function(oEvent){
			var oArgs, oQuery, sTab, sSubTab;
			oArgs = oEvent.getParameter("arguments");
			oQuery = oArgs["?query"];
			
			return {
				tab:  oQuery?.tab || _sDefaultTabName,
				subTab: oQuery?.subTab || _sDefaultSubTabName
			}
		}
	});
});