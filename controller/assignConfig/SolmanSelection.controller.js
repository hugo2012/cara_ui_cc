sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/core/routing/History",
	"sap/ui/model/json/JSONModel",
	'sap/ui/model/Filter',
	'sap/ui/model/FilterOperator',
	'sap/ui/core/Fragment',
	"sap/m/MessageBox",
	'../modules/Base'
], function (Controller, History, JSONModel, Filter, FilterOperator, Fragment, MessageBox, Base) {
	"use strict";

	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.assignConfig.SolmanSelection", {
		onInit: function () {
			Base.prototype.onInit.apply(this);

			this.getView().setModel(new JSONModel(), "assignConfigModel");
			this.fillRolloutProgram();
		},
		onAfterRendering: function (oEvent) {
			Base.prototype.onAfterRendering.apply(this);
			this.getView().byId("firstradio").setSelected(false);
			this.getView().byId("secondradio").setSelected(false);
			this.getView().byId("thirdradio").setSelected(false);

			this.getView().byId("reportDetails").setVisible(false);
			this.getView().byId("processDetails").setVisible(false);
			this.getView().byId("refProcessDetails").setVisible(false);

			this.getView().setModel(new JSONModel({
				"configProcessList": '',
			}), "valueHelpModel");

			this.byId("solmanId").setValue("");
			this.byId("solmandatafrom").setValue("");
			this.byId("solmandatato").setValue("");

			this.getView().getModel("assignConfigModel").setProperty("/enableNextButton", false);
		},

		onSelectFirstRadio: function (oEvent) {
			this.getView().byId("processDetails").setVisible(true);
			this.getView().byId("refProcessDetails").setVisible(false);
			this.getView().byId("reportDetails").setVisible(false);
			this._checkEnableNextBtn();
		},
		onSelectSecondRadio: function (oEvent) {
			this.getView().byId("refProcessDetails").setVisible(true);
			this.getView().byId("processDetails").setVisible(false);
			this.getView().byId("reportDetails").setVisible(false);
			this._checkEnableNextBtn();
		},
		onSelectThirdRadio: function (oEvent) {
			this.getView().byId("processDetails").setVisible(false);
			this.getView().byId("refProcessDetails").setVisible(false);
			this.getView().byId("reportDetails").setVisible(true);
			this._checkEnableNextBtn();
		},
		onNextBtnPress: function () {

			if (this.getView().byId("firstradio").getSelected()) {
				var selectedSolmanFrom = this.getView().getModel("assignConfigModel").getProperty('/selectedSolmanFromDetail');
				var template = this.getView().getModel("assignConfigModel").getProperty("/selectedTemplate");

				/* Check here */
				if (selectedSolmanFrom['Status'] === "R") {
					MessageBox.warning("This process is released already. Do you want to edit?", {
						actions: [MessageBox.Action.OK, MessageBox.Action.CANCEL],
						title: "Warning",
						emphasizedAction: MessageBox.Action.OK,
						onClose: function (sAction) {
							if (sAction === MessageBox.Action.CANCEL) {
								return;
							} else { // Navigate
								this.navTo("AssignConfig", "edit", {
									template: template,
									mode: "E",
									solmanidfrom: selectedSolmanFrom['Solmanid'],
									solmanfrdes: selectedSolmanFrom['E2edesc'],
									l3voccidfrom: selectedSolmanFrom['L3vOccId']
								});
							}
						}.bind(this)
					});
				} else {
					this.navTo("AssignConfig", "edit", {
						template: template,
						mode: "E",
						solmanidfrom: selectedSolmanFrom['Solmanid'],
						solmanfrdes: selectedSolmanFrom['E2edesc'],
						l3voccidfrom: selectedSolmanFrom['L3vOccId']
					});
				}
			} else if (this.getView().byId("secondradio").getSelected()) {
				var template = this.getView().getModel("assignConfigModel").getProperty("/selectedTemplate");
				var selectedTemplateRef = this.getView().getModel("assignConfigModel").getProperty("/selectedTemplateRef");
				var selectedSolmanFrom = this.getView().getModel("assignConfigModel").getProperty('/selectedSolmanFromDetail');
				var selectedSolmanTo = this.getView().getModel("assignConfigModel").getProperty('/selectedSolmanToDetail');
				var selectedSolmanIdFrom = selectedSolmanFrom['Solmanid'];
				var selectedSolmanIdTo = selectedSolmanTo['Solmanid'];

				// Checking copy function node duplication
				Promise.all([
					this.getService().getReleaseDetail(template, "", "E", selectedSolmanIdTo, ""),
					this.getService().getReleaseDetail(selectedTemplateRef, "", "E", selectedSolmanIdFrom, ""),
					this.getService().getReleaseDetail(template, selectedTemplateRef, "C", selectedSolmanIdFrom, selectedSolmanIdTo)
				]).then(([aToProcessDetail, aFromProcessDetail, aCopiedDetail]) => {
					if (aToProcessDetail.length + aFromProcessDetail.length !== aCopiedDetail.length) {
						MessageBox.warning("Some nodes already exists, do you want to copy ?", {
							actions: [MessageBox.Action.OK, MessageBox.Action.CANCEL],
							title: "Warning",
							emphasizedAction: MessageBox.Action.OK,
							onClose: function (sAction) {
								if (sAction === MessageBox.Action.CANCEL) {
									return;
								} else { // Navigate
									this.navTo("AssignConfig", "edit", {
										template: template,
										templateref: selectedTemplateRef,
										mode: "C",
										// mode: "C",
										solmanidfrom: selectedSolmanIdFrom,
										solmanidto: selectedSolmanIdTo,
										solmanfrdes: selectedSolmanFrom['E2edesc'],
										solmantodes: selectedSolmanTo['E2edesc'],
										l3voccidfrom: selectedSolmanFrom['L3vOccId'],
										l3voccidto: selectedSolmanTo['L3vOccId']
									});
								}
							}.bind(this)
						});
					} else {
						this.navTo("AssignConfig", "edit", {
							template: template,
							templateref: selectedTemplateRef,
							mode: "C",
							// mode: "C",
							solmanidfrom: selectedSolmanIdFrom,
							solmanidto: selectedSolmanIdTo,
							solmanfrdes: selectedSolmanFrom['E2edesc'],
							solmantodes: selectedSolmanTo['E2edesc'],
							l3voccidfrom: selectedSolmanFrom['L3vOccId'],
							l3voccidto: selectedSolmanTo['L3vOccId']
						});
					}
				})

			} else if (this.getView().byId("thirdradio").getSelected()) {
				this.navTo("Report");
			}
		},

		onInputValueHelpRequest: function (sId, oEvent) {
			var oView = this.getView();
			let that = this;
			// create dialog lazily
			if (!that.oValueHelpDialog) {
				// load asynchronous XML fragment
				Fragment.load({
					id: oView.getId(),
					name: "com.bosch.rbf0.cara.configcatalogue.view.fragment.ConfigProcessValueHelpDialog",
					controller: that
				}).then(function (oDialog) {

					that.oValueHelpDialog = oDialog;
					oView.addDependent(oDialog);
					oDialog.open();
					that.refreshValueHelpDialog(sId, oDialog);
				});
			} else {
				that.oValueHelpDialog.open();
				that.refreshValueHelpDialog(sId, that.oValueHelpDialog);
			}
			that.sSourceOpenValueHelpId = sId;
			that.oSourceOpenValueHelp = oEvent.getSource();
		},
		refreshValueHelpDialog: function (sId, oDialog){
			this.byId("idSearchInput").setValue("");
			oDialog.setBusy(true);
			this.fillValueHelpTable(sId).finally(()=> {
				oDialog.setBusy(false);
			})
		},
		onDiaglogTableCellClick: function (event) {
			var selectedLength = event.getParameters().rowBindingContext.sPath.split('/').length;
			var index = event.getParameters().rowBindingContext.sPath.split('/subnode')[0].length;
			var selectedContext = event.getSource().getModel("treeModelList").getData();
			if (event.getSource().getModel("treeModelList").getProperty(event.getParameters().rowBindingContext.sPath).subnode) {
				MessageBox.error("Please select child Node!");
			} else {
				for (var k = 1; k < selectedLength; k++) {
					selectedContext = selectedContext[event.getParameters().rowBindingContext.sPath.split('/')[k]];
				}
				var selectedDtoMap = selectedContext && (selectedContext['Solmanid'] + ' - ' + selectedContext['Variant']);
				if (this.sSourceOpenValueHelpId === 'solmandatato') {
					this.getView().getModel("assignConfigModel").setProperty('/selectedSolmanToDetail', selectedContext);
				} else if (this.sSourceOpenValueHelpId === 'solmandatafrom') {
					this.getView().getModel("assignConfigModel").setProperty('/selectedSolmanFromDetail', selectedContext);
				} else if (this.sSourceOpenValueHelpId === 'solmanId') {
					this.getView().getModel("assignConfigModel").setProperty('/selectedSolmanFromDetail', selectedContext);
				}
				this.oSourceOpenValueHelp.setValue(selectedDtoMap);
				this.oValueHelpDialog.close();

				this._checkEnableNextBtn();
				if (this.getView().byId("secondradio").getSelected() && !this._sameSomanCopyChecking()) return;
			}
		},
		onDialogCancelBtnPressed: function (oEvent) {
			this.oValueHelpDialog.close();
		},
		onDialogSearchInputLiveChange: function (oEvent) {
			let value = oEvent.getParameters().value;
			let variantFilter = new sap.ui.model.Filter("Variant", sap.ui.model.FilterOperator.Contains, value);
			let solmanFilter = new sap.ui.model.Filter("Solmanid", sap.ui.model.FilterOperator.Contains, value);
			let aFilter = new sap.ui.model.Filter({
				filters: [variantFilter, solmanFilter]
			});
			let oConfigTree = this.byId("ConfigTreeTable");
			oConfigTree.getBinding("rows").filter(aFilter);
			if (value) {
				oConfigTree.expandToLevel(10);
			} else {
				oConfigTree.collapseAll();
			}

		},

		fillRolloutProgram: function () { // Get all template by program and set default template
			var that = this;
			this.getService().getAllTemplate().then(
				function (aData) {
					this.getView().getModel("assignConfigModel").setProperty("/templateSet", aData);

					/* Select the last template */
					var sSelectedKey = aData[aData.length - 1].Template;
					setTimeout(function () { // Wait for combox render is done
						this.getView().byId("selecttemp").setSelectedKey(sSelectedKey);
						this.getView().byId("selecttempCopyFrom").setSelectedKey(sSelectedKey);
					}.bind(this), 500);

					this.getView().byId("solmandatafrom").setValue("");
					this.getView().byId("solmandatato").setValue("");

					this.getView().getModel("assignConfigModel").setProperty('/selectedSolmanFromDetail', null);
					this.getView().getModel("assignConfigModel").setProperty('/selectedSolmanToDetail', null);

					// this.getDropdownValues();// Fill suggestion of first radio button and suggestion of copy to in second radio button
				}.bind(this),
				function (oError) {}
			);
		},
		fillValueHelpTable: function (sId) {
			var template = "";
			if (sId === "solmandatafrom") {
				template = this.getView().getModel("assignConfigModel").getProperty("/selectedTemplateRef");
			} else {
				template = this.getView().getModel("assignConfigModel").getProperty("/selectedTemplate");
			}
			return this.getService().getProcess(template).then(
				function (aData) {
					var mappedList = this.mappingConfigProcess(aData);
					var model = new sap.ui.model.json.JSONModel({
						"results": mappedList
					});

					var otreetable = this.byId("ConfigTreeTable");
					otreetable.setModel(model, "treeModelList");
					// otreetable.setModel(model);
					otreetable.bindRows({
						path: "treeModelList>/results",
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

				}.bind(this),
				function (oError) {}
			);
		},
		mappingConfigProcess: function (array) {
			var that = this;
			var aResult = [];
			var oMappingTable = {};
			array.forEach(function (item) {
				// Init
				oMappingTable["Variant:" + item.Variant] = item;
				oMappingTable["Variant:" + item.Variant].__metadata = undefined;
				oMappingTable["E2edesc:" + item.E2edesc] = oMappingTable["E2edesc:" + item.E2edesc] || {
					subnode: []
				};
				oMappingTable["Bmsprocess:" + item.Bmsprocess] = oMappingTable["Bmsprocess:" + item.Bmsprocess] || {
					subnode: []
				};

				oMappingTable["E2edesc:" + item.E2edesc].path = item.E2edesc;
				oMappingTable["Bmsprocess:" + item.Bmsprocess].path = item.Bmsprocess;

				oMappingTable["E2edesc:" + item.E2edesc].subnode.push(oMappingTable["Variant:" + item.Variant]);
				oMappingTable["Bmsprocess:" + item.Bmsprocess].subnode.push(oMappingTable["E2edesc:" + item.E2edesc]);

				oMappingTable["E2edesc:" + item.E2edesc].subnode = that._getNonDuplicateEntry(oMappingTable["E2edesc:" + item.E2edesc].subnode);
				oMappingTable["Bmsprocess:" + item.Bmsprocess].subnode = that._getNonDuplicateEntry(oMappingTable["Bmsprocess:" + item.Bmsprocess]
					.subnode);

				aResult.push(oMappingTable["Bmsprocess:" + item.Bmsprocess]);
			});
			return that._getNonDuplicateEntry(aResult);
		},
		_checkEnableNextBtn: function () {
			if (this.getView().byId("secondradio").getSelected()) {
				if (this.byId("solmandatafrom").getValue() && this.byId("solmandatato").getValue()) {
					this.getView().getModel("assignConfigModel").setProperty("/enableNextButton", true);
				} else {
					this.getView().getModel("assignConfigModel").setProperty("/enableNextButton", false);
				}

			} else if (this.getView().byId("firstradio").getSelected()) { // First is selected
				if (this.byId("solmanId").getValue()) {
					this.getView().getModel("assignConfigModel").setProperty("/enableNextButton", true);
				}
			} else { // Third is selected					
				this.getView().getModel("assignConfigModel").setProperty("/enableNextButton", true);
			}
		},
		_sameSomanCopyChecking: function () {
			var sFromValue = this.getView().byId("solmandatafrom").getValue();
			var sToValue = this.getView().byId("solmandatato").getValue();
			if (sFromValue && sFromValue === sToValue) {
				MessageBox.warning("From and To Process ID should not be the same", {
					icon: MessageBox.Icon.WARNING,
					title: "Warning",
					initialFocus: null
				});
				this.getView().byId("solmandatafrom").setValue("");
				this.getView().byId("solmandatato").setValue("");
				this.getView().getModel("assignConfigModel").setProperty('/selectedSolmanFromDetail', null);
				this.getView().getModel("assignConfigModel").setProperty('/selectedSolmanToDetail', null);
				return false;
			}

			var selectedSolmanFrom = this.getView().getModel("assignConfigModel").getProperty('/selectedSolmanFromDetail');
			var selectedSolmanTo = this.getView().getModel("assignConfigModel").getProperty('/selectedSolmanToDetail');
			// Check release status
			if (selectedSolmanFrom && selectedSolmanFrom['Status'] !== "R") { // From process should be always released
				MessageBox.warning("From Process ID should be in released status", {
					icon: MessageBox.Icon.WARNING,
					title: "Warning",
					initialFocus: null
				});
				this.getView().byId("solmandatafrom").setValue("");
				this.getView().getModel("assignConfigModel").setProperty('/selectedSolmanFromDetail', null);
				return false;
			}

			if (selectedSolmanTo && selectedSolmanTo['Status'] === "R") {
				MessageBox.warning("To Process ID should not be in released status", {
					icon: MessageBox.Icon.WARNING,
					title: "Warning",
					initialFocus: null
				});
				this.getView().byId("solmandatato").setValue("");
				this.getView().getModel("assignConfigModel").setProperty('/selectedSolmanToDetail', null);
				return false;
			}

			return true;
		},
		_getNonDuplicateEntry: function (aEntry) { // Get non duplicate entries folowing by path
			return aEntry.filter(function (item, pos) {
				return aEntry.indexOf(item) == pos;
			})
		}
	});
});