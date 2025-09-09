sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/model/Sorter",
	"sap/ui/core/Fragment",
	"sap/ui/core/ValueState"
], function (Controller, JSONModel, Filter, FilterOperator, Sorter, Fragment, ValueState) {
	"use strict";

	/******************************* Only apply for sap.ui.table *************************/
	class TableSortFilterPopup {
		constructor() {
			this._sRefProperty = "";
			this._oRefTableControl = null;
			this._oFilterData = {}; // Property -> selection data
			this._oDisplayData = {}; // Store actual dispay data
			this.oController = null;
			this.oTargetColumn = null;
			this._oPopover = null;
			this._oSorter = null;
			this._fInitDataLoad = null
		}

		openPopup(oEvent, sProperty) {
			oEvent.preventDefault();
			let oTarget = oEvent.getSource();
			this.oTargetColumn = oTarget;
			if (!this.oController.getView().getModel("tableSortFilterModel")) {
				this.oController.getView().setModel(new JSONModel(), "tableSortFilterModel");
			}

			this._sRefProperty = sProperty;
			var that = this.oController;
			var oView = this.oController.getView();
			if (!this.oController._pPopover) {
				this.oController._pPopover = Fragment.load({
					id: oView.getId(),
					name: "com.bosch.rbf0.cara.configcatalogue.view.fragment.TableSortFilterPopup",
					controller: that
				}).then(function (oPopover) {
					oView.addDependent(oPopover);
					return oPopover;
				});
			}
			that._pPopover.then(function (oPopover) {
				this._oPopover = oPopover;
				oPopover.openBy(oTarget);

				// Start Rendering item
				let oColListItem = new sap.m.CustomListItem({
					selected: "{tableSortFilterModel>selected}"
				});
				if (this._oFilterData[sProperty].length && this._oFilterData[sProperty][0].propertyValue instanceof Date) {
					// The column is date 
					oColListItem.addContent(
						new sap.m.Text({
							text: "{path: 'tableSortFilterModel>propertyValue', type: 'sap.ui.model.type.Date', formatOptions: { pattern: 'dd/MM/yyyy' }}"
						})
					)

				} else { // In this case no data yet or data is type of string not matter Text format used
					oColListItem.addContent(
						new sap.m.Text({
							text: "{tableSortFilterModel>propertyValue}"
						})
					)
				}
				this.oController.byId("filterOptionList").bindItems({
					path: "tableSortFilterModel>/filterList",
					template: oColListItem
				});
			}.bind(this));

			let aDisplayItem = this._oFilterData[sProperty].filter((oData) => this._oDisplayData[sProperty].includes(oData.propertyValue));
			// Create draft data which have ref to root datal
			let aCloneDisplayItem = aDisplayItem.map(oData => {
				return {
					...oData,
					ref: oData,
				}
			})

			this.oController.getView().getModel("tableSortFilterModel").setProperty("/filterList", aCloneDisplayItem);
		}
		onClose() {
			this._oPopover.close();
		}
		setPopupTable(oController, oTableControl) { // Call this when fill data to table
			this.oController = oController;
			this._oRefTableControl = oTableControl;
			this.oFilter = null;
			this._oFilterMap = {};
			this._fInitDataLoad = new Promise((resolve, reject) => {
				let fCallback = function (oEvent) {
					resolve();
					oTableControl.detachRowsUpdated(fCallback)
				}.bind(this);

				oTableControl.attachRowsUpdated(fCallback)
			}).then(function (){
			
				this._extractFilterData();
				this._extractDisplayData();

				oTableControl.getBinding("rows").attachChange(function (oEvent) {
					// Update display list
					this._extractDisplayData();
				}.bind(this))

				oTableControl.attachFilter(this.onFilter.bind(this));

				this._getFilterableColumn().forEach(function (oColumn) {
					let sProperty = this._getColumnFilterProperty(oColumn);
					// let oIconData = this._oIconData[sProperty];
					let bIsUseStandard = !oColumn.mEventRegistry.columnMenuOpen; // columnMenuOpen handler not exit => use Stander
					if (bIsUseStandard) {
						oColumn.addCustomData(new sap.ui.core.CustomData({
							key: "useCustomFilter",
							value: false
						}))
					} else {
						oColumn.addCustomData(new sap.ui.core.CustomData({
							key: "useCustomFilter",
							value: true
						}))
					}
				}.bind(this));
			}.bind(this));
		}
		_extractFilterData() {
			this._oFilterData = {};
			var aTableData =this._oRefTableControl.getBinding("rows").getAllCurrentContexts().map(oContext => oContext.getObject());

			this._getFilterableColumn().forEach(function (oColumn) {
				var sProperty = this._getColumnFilterProperty(oColumn);

				var aPropertyDataSet = aTableData
					.map(function (oData) {
						return oData[sProperty];
					})
					.filter(function (item, pos, arr) { // Remove duplicate
						return arr.indexOf(item) == pos;
					})
					.map(function (oItem) { // Create selection data
						return {
							selected: false,
							propertyValue: oItem
						}
					});

				this._oFilterData[sProperty] = aPropertyDataSet;

				// this._oIconData[sProperty] = {
				// 	sorted: false,
				// 	filtered: false
				// };
			}.bind(this));
		}

		_extractDisplayData() {
			this._oDisplayData = {};
			var that = this;
			var aContext = this._oRefTableControl.getBinding("rows").getAllCurrentContexts();
			var aTableColumn = this._oRefTableControl.getColumns();
			aContext.forEach(oContext => {
				var oData = oContext.getObject();
				aTableColumn.forEach(function (oColumn) {
					var sProperty = that._getColumnFilterProperty(oColumn);
					if (!sProperty) return;

					if (!that._oDisplayData[sProperty]) {
						that._oDisplayData[sProperty] = [];
					}
					that._oDisplayData[sProperty].push(oData[sProperty]); // Store data
				});
			});

			// After display data is calculate, unselected the unvisible selection
			for (var sProperty in that._oFilterData) {
				let aSelectedPropertyValue = [];
				that._oFilterData[sProperty].forEach(function (oData) {
					if (!that._oDisplayData[sProperty] || !that._oDisplayData[sProperty].includes(oData.propertyValue)) {
						// This value not in display data
						// Set not be selected
						oData.selected = false;
					}
				});

			}
		}
		onFilterUpdateAndClose() { // Call by ownerview, this refer to owner view
			var aTableFilter = [];
			var bIsFiltered = false;
			// Update selection data from draft data
			for (let oData of this.oController.getView().getModel("tableSortFilterModel").getProperty("/filterList")) {
				oData.ref["selected"] = oData["selected"];
				if (oData.ref["selected"]) {
					bIsFiltered = true;
				}
			}

			// Rebuild custom filter
			for (var sProperty in this._oFilterData) {
				let aSelectedPropertyValue = [];
				this._oFilterData[sProperty].map(function (oData) {
					if (oData.selected && oData.propertyValue && (typeof oData.propertyValue === 'string' || oData.propertyValue instanceof String)) {
						aSelectedPropertyValue.push(oData.propertyValue.toUpperCase());
					} else if (oData.selected && oData.propertyValue && oData.propertyValue instanceof Date) { // Other type Date, Number
						aSelectedPropertyValue.push(oData.propertyValue.getTime());
					}
				}.bind(this))

				if (aSelectedPropertyValue.length > 0) {
					aTableFilter.push(
						new sap.ui.model.Filter({
							path: sProperty,
							test: function (oValue) {
								return aSelectedPropertyValue.includes(oValue);
							}
						})
					)

					// this._oIconData[sProperty].filtered = true;
				} else {
					// this._oIconData[sProperty].filtered = false;
				}
			}

			let oFilter = new sap.ui.model.Filter({
				filters: aTableFilter,
				and: true
			});

			this.addFilter("excellike", oFilter);
			this.oTargetColumn.setFiltered(bIsFiltered);
			this.onClose();

		}
		onSorterChange(sOrder) {
			this._oRefTableControl.sort(this.oTargetColumn, sOrder);
			this.onClose();
		}
		_getColumnFilterProperty(oColumnControl) {
			return oColumnControl.getFilterProperty() || oColumnControl.getSortProperty();
		}
		_removeArrayDuplicate(aArray) {
			return aArray.filter(function (item, pos) {
				return aArray.indexOf(item) == pos;
			})
		}
		_getFilterableColumn() {
			var aTableColumn = this._oRefTableControl.getColumns();
			return aTableColumn.filter(function (oColumn) {
				let sProperty = this._getColumnFilterProperty(oColumn);
				if (!sProperty) return false;
				else return true;
			}.bind(this));
		}
		getColumnUseDefaultFilter() {
			return this._getFilterableColumn().filter(oColumn => oColumn.data("useCustomFilter") === false);
		}
		onClear() {
			this.removeFilter(["excellike", "default"]);

			// Reset selected
			for (const [sKey, aValue] of Object.entries(this._oFilterData)) {
				for (let oItemData of aValue) {
					oItemData.selected = false;
				}
			}

			// Remove all filter icon
			this._getFilterableColumn().forEach(function (oColumn) {
				let sProperty = this._getColumnFilterProperty(oColumn);

				oColumn.setFilterValue("");
				oColumn.setFiltered(false);
				oColumn.setSorted(false);

				// this._oIconData[sProperty].filtered = false;
				// this._oIconData[sProperty].sortOrder = null;
			}.bind(this));

			this._oRefTableControl.getBinding("rows").sort(null);

		}

		//////////////////////////////////////// Next improvement for custom filter ///////////////////////////
		// Merge custom filter manager and tablesortfilterpopup
		addFilter(sFilterName, oFilter) {
			let aCurrentFilter = this._oRefTableControl.getBinding().aFilters;
			if (this._oFilterMap[sFilterName]) {
				// Already exist, update
				let iUpdateIndex = aCurrentFilter.indexOf(this._oFilterMap[sFilterName]);
				if (iUpdateIndex !== -1) {
					aCurrentFilter[iUpdateIndex] = oFilter;
				}

			} else {
				aCurrentFilter.push(oFilter);
			}

			this._oFilterMap[sFilterName] = oFilter;
			this._oRefTableControl.getBinding().filter(aCurrentFilter);
		}

		removeFilter(aFilterName) {
			let aFilter = [];
			for (let sFilterName of Object.keys(this._oFilterMap)) {

				if (!aFilterName.includes(sFilterName)) {
					aFilter.push(this._oFilterMap[sFilterName]);
				} else {
					delete this._oFilterMap[sFilterName];
				}

			}

			this._oRefTableControl.getBinding().filter(aFilter);
		}

		// Clone and modified from sap.ui.table.Column source
		onFilter(oEvent) {
			oEvent.preventDefault();
			var sValue = oEvent.getParameter("value");
			var oFilterColumn = oEvent.getParameter("column");
			var aFilters = [];
			oFilterColumn.setProperty("filtered", !!sValue, true);
			oFilterColumn.setProperty("filterValue", sValue, true);

			for (let oColumn of this.getColumnUseDefaultFilter()) {
				let oFilter, sState;

				try {
					oFilter = oColumn._getFilter();
					sState = ValueState.None;
				} catch (e) {
					sState = ValueState.Error;
				}
				if (oFilter) {
					aFilters.push(oFilter);
				}

				oColumn._updateIcons();
			}

			this.addFilter("default", new Filter({
				filters: aFilters,
				and: true
			}))
		}

	};

	return new TableSortFilterPopup();
});