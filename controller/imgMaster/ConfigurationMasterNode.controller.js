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
	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.imgMaster.ConfigurationMasterNode", {
		onInit: function () {
			Base.prototype.onInit.apply(this);
			var that = this;
			var oViewModel;
			oViewModel = new JSONModel();
			this.getView().setModel(oViewModel, "worklistView");
			this.getOwnerComponent().setModel(new JSONModel(), "screenModel");

			this.getOwnerComponent().getRouter().getRoute("ImgMaster-create").attachPatternMatched(this.onRouteMatched, this);

			sap.ui.getCore().getEventBus().subscribe("CreateConfigurationDetail", "UnselectItem", function (sChannel, sEvent, aItem) {
				// Remove item
				aItem.forEach((oItem)=>{
					selectedImgPathMap[oItem.ImgPath] = false;
				})

				this.getView().byId("TreeTable").fireRowsUpdated();
			}.bind(this));

			this.getView().byId("TreeTable").attachRowsUpdated(function (oEvent) {
				var oTable = oEvent.getSource();
				var aRow = oTable.getRows();
				var parentId = oTable.getId();
				aRow.forEach(function (oRow, iRenderIndex) {
					// In TreeTable, if it has 1000 nodes. It's only display about 10 rows at a time.
					// iRenderIndex refer to index from 0 - 9 which is displayed on screen
					// iRowIndex refer to real index of the row from 0 - 999 in the dataset of 1000 nodes
					let iRowIndex = oRow.getIndex();
					let sSelectBoxQuery = `#${parentId}-rowsel${iRenderIndex}`; // used "iRenderIndex" displaying in html tree
					if (!oRow.getBindingContext()) {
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

					// Child node: Try to create nodePath, check if nodePath is already created
					if (!oBindedContext.ImgPath) {
						let aPart = sPath.split('/items/');
						let aNode = [];
						for (var endIndex = 1; endIndex <= aPart.length; endIndex++) {
							var aSlicedPart = aPart.slice(0, endIndex);
							var sPartPath = aSlicedPart.join("/items/");
							aNode.push(oTable.getModel().getProperty(sPartPath).Parent);
						}
						oBindedContext.selectedNode = aNode;
						oBindedContext.ImgPath = aNode.join(" -> ");
					}

					if (ImgMasterHelper.checkImgMasterExist.call(that, oBindedContext.ImgPath)) {
						// this imgMaster has been created disable checkbox
						oTable.removeSelectionInterval(iRowIndex, iRowIndex);
						$(sSelectBoxQuery).addClass("disabledRowSelectionCell");
						return;
					}

					// Check if imgPath is selected
					if (selectedImgPathMap[oBindedContext.ImgPath]) {
						// This not userinteraction so even when calling event handling function, no performance issue
						oTable.addSelectionInterval(iRowIndex, iRowIndex);
					} else {
						oTable.removeSelectionInterval(iRowIndex, iRowIndex);
					}

					// Valid node enable checkbox
					$(sSelectBoxQuery).removeClass("disabledRowSelectionCell");
					oBindedContext.enableForCreate = true;
				})
			}.bind(this));

			this.fillTreeTable();
			ImgMasterHelper.promiseGetAllImgMaster.call(this); // Store all img node   
		},
		
		onAfterRendering: function (){
			Base.prototype.onAfterRendering.apply(this);
		},
		
		onRouteMatched: function () {
			selectedImgPathMap = {};
			this.byId("searchField").setValue("");
			this.getOwnerComponent().getModel("screenModel").setProperty("/isChanged", false); // Check to na
		},

		onPressviewBackbutton: function () {
			var that = this;
			if (that.getOwnerComponent().getModel("screenModel").getProperty("/isChanged")) {
				sap.m.MessageBox.confirm("Do you want discard all changes ?", {
					actions: [sap.m.MessageBox.Action.OK, sap.m.MessageBox.Action.CANCEL],
					emphasizedAction: sap.m.MessageBox.Action.OK,
					onClose: function (sAction) {
						if (sAction === sap.m.MessageBox.Action.OK) {
							that.navTo("ImgMaster");
						}
					}
				});
			} else {
				that.navTo("ImgMaster");
			}
		},
		onTableItemChange: function (oEvent) {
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
				if (!oItemToSend.enableForCreate) { // This is not visible for create
					oEvent.getSource().removeSelectionInterval(iChangedIndex, iChangedIndex);
					return;
				}

				// New selection
				selectedImgPathMap[oItemToSend.ImgPath] = true;
				bIsRemove = false;
			} else {
				// Remove selection
				selectedImgPathMap[oItemToSend.ImgPath] = false;
				bIsRemove = true;
			}

			sap.ui.getCore().getEventBus().publish("MasterImgNodeTreeTable", "ItemChange", {
				aItem: this._buildExchangeData([oItemToSend]),
				bIsRemove: bIsRemove
			});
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

		fillTreeTable: function () {
			this.byId("TreeTable").setModel(new JSONModel({
				results: []
			}));
			this.setBusy(true);
			this.getService().getAllMasterConfig().then(
				function (aData) {
					var filteredList = this._processNodeData(aData);
					var model = new sap.ui.model.json.JSONModel({
						"results": filteredList
					});
					// sap.ui.getCore().setModel(model);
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
					this.setBusy(false);

					/* Filter handling */
					var aKey = [];
					var aFilteredComponentModule = filteredList.filter(function (item) {
						aKey.push(item.Parent);
						var parent = item.Serial.split('.').slice(0, -1).join('.');
						if (parent) {
							return false;
						} else {
							return true;
						}
					});
					var comboBoxModel = new sap.ui.model.json.JSONModel({
						"results": aFilteredComponentModule
					});
					var oComboBox = this.byId("filterComboBox");
					oComboBox.setModel(comboBoxModel);
					oComboBox.bindItems({
						path: "/results",
						template: this.byId("itemTemplate")
					});
					// oComboBox.setSelectedKeys(aKey);// Select all first
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		_buildExchangeData: function (aData) {
			let aExchangeData = [];
			for (let oData of aData) {
				var copyTreeData = Object.assign({}, oData); // Swallow copy
				// copyTreeData.template_no = this.getView().getModel("workModel") && this.getView().getModel("workModel").getProperty("/seltemplate");
				// copyTreeData.solmanid = this.getView().getModel("workModel") && this.getView().getModel("workModel").getProperty("/processId");
				// copyTreeData.processDescription = this.getView().getModel("workModel") && this.getView().getModel("workModel").getProperty(
				// 	"/processDescr");
				// copyTreeData.category = "";
				// copyTreeData.remarks = "";
				// copyTreeData.comVal = "";
				// copyTreeData.keyVal = "";
				// copyTreeData.Prog = this.selectedProgram || null;
				copyTreeData.Mod = copyTreeData.rootComponent;
				// copyTreeData.lastComponent = copyTreeData.Parent; // Last node, for display onl
				aExchangeData.push(copyTreeData);
			}

			return aExchangeData;
		},
		_processNodeData: function (aNode) {
			var aProcessedData = [];
			var oNodeMap = {};
			aNode.forEach(function (oNode) {
				oNodeMap[oNode.Serial] = oNode;
				oNode.__metadata = null;
			});

			aNode.forEach(function (oNode) {
				// There may be some abandon node which parent cannot be found
				// Abandon node will be not displayed
				// Ex: Current serial 3.4.5, parent is 3.4 but 3.4 not exist

				var sSerial = oNode.Serial;
				var sParentSerial = oNode.Serial.split('.').slice(0, -1).join('.');

				if (oNodeMap[sParentSerial]) { // Parent node is exist
					oNodeMap[sParentSerial].items = oNodeMap[sParentSerial].items || [];

					// Update child information in to parent node, link the child node to parent through reference
					oNodeMap[sParentSerial].items.push(oNodeMap[sSerial]);
				} else if (!sParentSerial) { // Root node, mean this is rootNode, parentSerial is empty
					aProcessedData.push(oNodeMap[sSerial]);
				}

				// Update rootComponent, selft update incase already root serial
				let sRootSerial = sSerial.split('.')[0];
				if (oNodeMap[sRootSerial]) {
					oNodeMap[sSerial].rootComponent = oNodeMap[sRootSerial].Parent;
				}
			});

			return aProcessedData;
		},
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
		}

	});
});