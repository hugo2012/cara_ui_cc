sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/core/routing/History",

	"../modules/ImgMasterHelper",
	"../modules/Base"
], function (Controller, JSONModel, Filter, FilterOperator, History, ImgMasterHelper, Base) {
	"use strict";

	var selectedImgPathMap = {}; // Contain all selected img path
	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.assignConfig.ConfigurationNodeTable", {
		/* =========================================================== */
		/* Event handlers                                              */
		/* =========================================================== */
		onInit: function () {
			Base.prototype.onInit.apply(this);

			var that = this;
			var oViewModel;
			oViewModel = new JSONModel();
			this.getView().setModel(oViewModel, "worklistView");
			this.getView().setModel(new JSONModel(), "workModel");

			this.getOwnerComponent().getRouter().getRoute("AssignConfig-edit").attachPatternMatched(this.onRouteMatched, this);

			sap.ui.getCore().getEventBus().subscribe("AssignConfig", "DetailUpdateSelectedImg", function (sChannel, sEvent, aItem) {
				for (let oItem of aItem) {
					selectedImgPathMap[oItem.imgPath] = oItem.selected
				}

				this.getView().byId("TreeTable").fireRowsUpdated();
			}.bind(this));

			this.getView().byId("TreeTable").attachRowsUpdated(function (oEvent) {
				var oTable = oEvent.getSource();
				var aRow = oTable.getRows();
				var parentId = oTable.getId();
				aRow.forEach(function (oRow, iRenderIndex) {
					// In TreeTable, if it has 1000 nodes. It only display about 10 rows at a time.
					// iRenderIndex refer to index from 0 - 9 which is displayed on screen
					// iRowIndex refer to real index of the row from 0 - 999 in the dataset of 1000 nodes
					let iRowIndex = oRow.getIndex();
					let sSelectBoxQuery = `#${parentId}-rowsel${iRenderIndex}`; // used "iRenderIndex" displaying in html tree
					if (!oRow.getBindingContext()) {
						oTable.removeSelectionInterval(iRowIndex, iRowIndex);
						$(sSelectBoxQuery).addClass("disabledRowSelectionCell");
						return;
					}
					let oBindedContext = oRow.getBindingContext().getObject();
					let sPath = oRow.getBindingContext().getPath();

					// The root node: disable checkbox, do nothing
					if (oBindedContext && oBindedContext.items) {
						oTable.removeSelectionInterval(iRowIndex, iRowIndex);
						$(sSelectBoxQuery).addClass("disabledRowSelectionCell");
						return;
					}

					if (oBindedContext.Flag) {
						// This node has been deactivated 
						oTable.removeSelectionInterval(iRowIndex, iRowIndex);
						$(sSelectBoxQuery).addClass("disabledRowSelectionCell");
						return;
					}

					// Check if imgPath is selected
					if (selectedImgPathMap[oBindedContext.ImgPath]) {
						// This is non userinteraction so even when calling event handling function, no performance issue
						oTable.addSelectionInterval(iRowIndex, iRowIndex);
					} else {
						oTable.removeSelectionInterval(iRowIndex, iRowIndex);
					}

					// Valid node enable checkbox
					$(sSelectBoxQuery).removeClass("disabledRowSelectionCell");
				})
			}.bind(this));
		},
		onAfterRendering: function (){
			Base.prototype.onAfterRendering.apply(this);
		},
		onRouteMatched: function (oEvent) { // For central team member screen
			selectedImgPathMap = {};
			let oArg = oEvent.getParameter("arguments");
			if (oArg && oArg["?query"]) {
				this.byId("labelRolloutProgram").setText(decodeURIComponent(oArg["?query"].template));
			}
			this.byId("searchField").setValue("");
			this.oldSelectionData = [];
			this.getOwnerComponent().getModel("screenModel").setProperty("/isChanged", false); // Check to navigate
			this.onInitData();
		},

		onPressBackButton: function () {
			var that = this;
			if (that.getOwnerComponent().getModel("screenModel").getProperty("/isChanged")) {
				sap.m.MessageBox.confirm("Do you want discard all changes ?", {
					actions: [sap.m.MessageBox.Action.OK, sap.m.MessageBox.Action.CANCEL],
					emphasizedAction: sap.m.MessageBox.Action.OK,
					onClose: function (sAction) {
						if (sAction === sap.m.MessageBox.Action.OK) {
							that.navTo("AssignConfig");
						}
					}
				});
			} else {
				that.navTo("AssignConfig");
			}
		},
		onTableSelectItemChange: function (oEvent) {
			// If not user interaction, should not update detail table. Non user interaction should handler by their own
			if (!oEvent.getParameter("userInteraction")) {
				return;
			}

			var iChangedIndex = oEvent.getParameter("rowIndex");
			var aSelectedIndex = oEvent.getSource().getSelectedIndices(); // Do not use param rowIndices
			var oItemToSend = oEvent.getParameter("rowContext").getObject();
			var bIsRemove;

			// Process data and send
			if (aSelectedIndex.includes(iChangedIndex)) {
				// New selection
				selectedImgPathMap[oItemToSend.ImgPath] = true;
				bIsRemove = false;
			} else {
				// Remove selection
				selectedImgPathMap[oItemToSend.ImgPath] = false;
				bIsRemove = true;
			}

			sap.ui.getCore().getEventBus().publish("AssignConfig", "NodeTableUpdateSelectedImg", {
				aItem: [oItemToSend],
				bIsRemove: bIsRemove
			});
		},
		onInitData: function () {
			this.byId("TreeTable").setModel(new JSONModel({
				results: []
			}));
			this.fillTreeTable();
		},
		onComboBoxSelectionChange: function (oEvent) {
			this.byId("filterBar").fireFilterChange(oEvent);
		},
		onSearch: function (oEvent) {
			this.byId("filterBar").fireFilterChange(oEvent);
		},
		onFilterBarFilterChange: function (oEvent) {
			var aTableFilter = [];

			/* Module filter */
			var aComboBoxSelectedKey = this.byId("filterComboBox").getSelectedKeys();
			var aComboBoxFilter = aComboBoxSelectedKey.map(function (sSelectedKey) {
				return new Filter({
					path: "rootComponent",
					operator: FilterOperator.EQ,
					value1: sSelectedKey
				});
			});
			var oModuleFilter = new Filter({
				filters: aComboBoxFilter,
				and: false
			});

			/* Search filter */
			var oSearchFilter = new Filter({
				path: "Parent",
				operator: FilterOperator.Contains,
				value1: this.byId("searchField").getValue()
			});

			/* Sum up a filter*/
			if (aComboBoxFilter.length) {
				aTableFilter.push(oModuleFilter);
			}
			aTableFilter.push(oSearchFilter);

			this.byId("TreeTable").getBinding("rows").filter([new Filter({
				filters: aTableFilter,
				and: true
			})]);

			/* Search is not empty */
			if (this.byId("searchField").getValue()) {
				this.byId("TreeTable").expandToLevel(10);
			} else {
				this.byId("TreeTable").collapseAll();
			}

		},

		/* =========================================================== */
		/* Updating the UI                                             */
		/* =========================================================== */
		fillTreeTable: function () {
			return ImgMasterHelper.promiseGetTreeDataImgMaster.call(this).then(
				function (oData) {
					var aTreeData = oData.treeData;
					var aRawData = oData.rawData;
					this.getView().getModel("workModel").setProperty("/nodeList", aRawData);
					var model = new sap.ui.model.json.JSONModel({
						"results": aTreeData
					});

					var otreetable = this.byId("TreeTable");
					otreetable.setModel(model);
					otreetable.bindRows({
						path: "/results",
						parameters: {
							countMode: "inline",
							numberOfExpandedLevels: 0,
							treeAnnotationProperties: {
								hierarchyLevelFor: 'HierarchyLevel',
								hierarchyNodeFor: 'NodeID',
								hierarchyParentNodeFor: 'ParentNodeID'
							}
						}
					});

					var aModuleList = aRawData.map(function (oData) { // String array
						return {
							component: oData.Mod
						}
					})
					var oModuleMap = {};
					aModuleList = aModuleList.filter(function (item, pos) {
						if (oModuleMap[item.component]) {
							return false
						} else {
							oModuleMap[item.component] = true;
							return true;
						}
					})

					var comboBoxModel = new sap.ui.model.json.JSONModel({
						"results": aModuleList
					});
					var oComboBox = this.byId("filterComboBox");
					oComboBox.setModel(comboBoxModel);
					oComboBox.bindItems({
						path: "/results",
						template: this.byId("itemTemplate")
					});

					return null;
				}.bind(this),
				function () {

				}
			);
		},

		/* =========================================================== */
		/* Data interaction                                            */
		/* =========================================================== */
		_getNonDuplicateEntry: function (aEntry) { // Get non duplicate entries folowing by path
			var oSeen = {};
			var aRet = [];
			for (var i in aEntry) {
				if (!oSeen.hasOwnProperty(aEntry[i].path)) {
					oSeen[aEntry[i].path] = true;
					aRet.push(aEntry[i]);
				}
			}
			return aRet;
		},
		_updateSelectionMapping: function () {
			selectionMapping = {}; //Contain mapping context path -> index
			var oTable = this.getView().byId("TreeTable");
			var selectedContext = oTable.getSelectedIndices();
			for (var i in selectedContext) {
				var tableContext = oTable.getContextByIndex(selectedContext[i]);
				var sPath = tableContext.getPath();
				var treeData = oTable.getModel().getProperty(sPath);
				if (treeData.items) {} else {
					selectionMapping[sPath] = selectedContext[i];
				}
			}
		},
	});
});