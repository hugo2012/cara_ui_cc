sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/core/routing/History",
	"../modules/Base"
], function (Controller, JSONModel, Filter, FilterOperator, History, Base) {
	"use strict";

	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.assignConfig.Edit", {
		navBack: function (){
			let oDetailScreen = this.byId("rightView");
			oDetailScreen.getController().navBackWithDataChecking();
		},
		onInit: function () {
			this.getOwnerComponent().setModel(new JSONModel({
				detailScreenRatio: "50%"
			}), "comparisonProcessbasedConfigurationModel")
		},
		
		onAfterRendering: function (){
			Base.prototype.onAfterRendering.apply(this);
		},

	});
});